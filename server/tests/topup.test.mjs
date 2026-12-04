/**
 * Kiểm thử nghiệp vụ/API với dữ liệu riêng; xem từng tên test để biết điều kiện đang được xác
 * minh.
 */
import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import app from "../src/app.js";
import { pool, one } from "../src/config/database.js";
import prisma from "../src/config/prisma.js";
import { session } from "../src/services/auth.service.js";
import { signature, canonical } from "../src/payments/vnpay.js";

const userId = randomUUID(),
  otherId = randomUUID();
let server,
  base,
  token,
  otherToken,
  topup,
  transactionNumber = Date.now();
const old = {
  merchant: process.env.VNPAY_TMN_CODE,
  secret: process.env.VNPAY_HASH_SECRET,
  frontend: process.env.FRONTEND_URL,
};
if (!["localhost", "127.0.0.1", "::1"].includes(new URL(process.env.DATABASE_URL).hostname))
  throw new Error("Local test DB required");
async function request(path, body, auth = token) {
  const response = await fetch(base + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(auth ? { Authorization: "Bearer " + auth } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, ...(await response.json()) };
}
function callback(t, changes = {}) {
  const params = {
    vnp_TmnCode: "TEST1234",
    vnp_TxnRef: t.merchant_ref,
    vnp_Amount: (BigInt(t.amount) * 100n).toString(),
    vnp_ResponseCode: "00",
    vnp_TransactionStatus: "00",
    vnp_TransactionNo: String(++transactionNumber),
    vnp_BankCode: "NCB",
    ...changes,
  };
  return { ...params, vnp_SecureHash: signature(params, "local-vnpay-test-secret") };
}
const ipn = (p) => request("/payments/vnpay/ipn?" + new URLSearchParams(p), undefined, null);
/**
 * Tạo yêu cầu nạp từ số tiền người dùng nhập; giữ cùng mã yêu cầu nếu chưa nhận được phản hồi.
 */
const create = async (amount) =>
  (await request("/wallet/topups/online", { amount, requestKey: randomUUID() })).data;
test.before(async () => {
  process.env.VNPAY_TMN_CODE = "TEST1234";
  process.env.VNPAY_HASH_SECRET = "local-vnpay-test-secret";
  process.env.FRONTEND_URL = "http://127.0.0.1:5173";
  for (const id of [userId, otherId]) {
    await pool.query(
      "INSERT INTO users(id,email,full_name,verified,updated_at) VALUES($1,$2,'Payment integration test',true,now())",
      [id, id + "@payment.test"],
    );
    await pool.query("INSERT INTO wallets(user_id) VALUES($1)", [id]);
  }
  token = await session(userId);
  otherToken = await session(otherId);
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  const users = [userId, otherId];
  await pool.query(
    "DELETE FROM wallet_topup_events WHERE topup_id IN (SELECT id FROM wallet_topups WHERE user_id=ANY($1::uuid[]))",
    [users],
  );
  for (const table of ["wallet_transactions", "wallet_topups", "notifications", "refresh_tokens"])
    await pool.query(`DELETE FROM ${table} WHERE user_id=ANY($1::uuid[])`, [users]);
  await pool.query("DELETE FROM wallets WHERE user_id=ANY($1::uuid[])", [users]);
  await pool.query("DELETE FROM users WHERE id=ANY($1::uuid[])", [users]);
  for (const [name, value] of [
    ["VNPAY_TMN_CODE", old.merchant],
    ["VNPAY_HASH_SECRET", old.secret],
    ["FRONTEND_URL", old.frontend],
  ])
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  await Promise.all([pool.end(), prisma.$disconnect()]);
});
test("checkout amount, signing encoding, request idempotency and ownership", async () => {
  assert.equal(
    canonical({ vnp_OrderInfo: "Nap vi + test", vnp_Amount: "500000", vnp_SecureHash: "ignored" }),
    "vnp_Amount=500000&vnp_OrderInfo=Nap+vi+%2B+test",
  );
  const body = { amount: "100000", requestKey: randomUUID() };
  topup = (await request("/wallet/topups/online", body)).data;
  assert.equal((await request("/wallet/topups/online", body)).data.id, topup.id);
  assert.equal((await request("/wallet/topups/online", { ...body, amount: "200000" })).status, 409);
  const url = new URL(topup.checkout_url);
  assert.equal(url.hostname, "sandbox.vnpayment.vn");
  assert.equal(url.searchParams.get("vnp_Amount"), "10000000");
  assert.equal(url.searchParams.get("vnp_Version"), "2.1.0");
  assert.equal(
    (await request("/wallet/topups/online/" + topup.id, undefined, otherToken)).status,
    404,
  );
  assert.equal(
    (await request("/wallet/topups/online", { amount: "4999", requestKey: randomUUID() })).status,
    422,
  );
});
test("browser return cannot credit money; forged callbacks and amount mismatch cannot credit money", async () => {
  const signed = callback(topup);
  const returned = await fetch(base + "/payments/vnpay/return?" + new URLSearchParams(signed), {
    redirect: "manual",
  });
  assert.equal(returned.status, 303);
  assert.equal(new URL(returned.headers.get("location")).searchParams.get("topup"), topup.id);
  assert.equal(
    (await one(pool, "SELECT balance FROM wallets WHERE user_id=$1", [userId])).balance,
    "0",
  );
  assert.equal((await ipn({ ...signed, vnp_SecureHash: "0".repeat(128) })).RspCode, "97");
  assert.equal((await ipn(callback(topup, { vnp_Amount: "999999" }))).RspCode, "04");
  assert.equal((await ipn(callback(topup, { vnp_TmnCode: "OTHER123" }))).RspCode, "97");
  assert.equal(
    (await one(pool, "SELECT balance FROM wallets WHERE user_id=$1", [userId])).balance,
    "0",
  );
});
test("20 concurrent valid callbacks credit once and log one event", async () => {
  const signed = callback(topup),
    results = await Promise.all(Array.from({ length: 20 }, () => ipn(signed)));
  assert.equal(results.filter((r) => r.RspCode === "00").length, 1);
  assert.equal(results.filter((r) => r.RspCode === "02").length, 19);
  assert.equal(
    (await one(pool, "SELECT balance FROM wallets WHERE user_id=$1", [userId])).balance,
    "100000",
  );
  assert.equal(
    (
      await one(pool, "SELECT count(*)::int AS n FROM wallet_transactions WHERE topup_id=$1", [
        topup.id,
      ])
    ).n,
    1,
  );
  assert.equal(
    (
      await one(pool, "SELECT count(*)::int AS n FROM wallet_topup_events WHERE topup_id=$1", [
        topup.id,
      ])
    ).n,
    1,
  );
  const second = await create("100000");
  assert.equal(
    (await ipn(callback(second, { vnp_TransactionNo: signed.vnp_TransactionNo }))).RspCode,
    "99",
  );
});
test("cancellation has no credit; a verified delayed success after expiry is processed once", async () => {
  const cancelled = await create("5000");
  assert.equal(
    (
      await ipn(
        callback(cancelled, {
          vnp_ResponseCode: "24",
          vnp_TransactionStatus: "02",
          vnp_TransactionNo: "0",
        }),
      )
    ).RspCode,
    "00",
  );
  assert.equal((await request("/wallet/topups/online/" + cancelled.id)).data.status, "CANCELLED");
  const expired = await create("20000");
  await pool.query("UPDATE wallet_topups SET expires_at=now()-interval '1 minute' WHERE id=$1", [
    expired.id,
  ]);
  assert.equal((await request("/wallet/topups/online/" + expired.id)).data.status, "EXPIRED");
  const signed = callback(expired);
  assert.equal((await ipn(signed)).RspCode, "00");
  assert.equal((await ipn(signed)).RspCode, "02");
  assert.equal(
    (await one(pool, "SELECT balance FROM wallets WHERE user_id=$1", [userId])).balance,
    "120000",
  );
});
test("missing credentials disable online checkout without exposing secrets", async () => {
  delete process.env.VNPAY_HASH_SECRET;
  const methods = (await request("/wallet/payment-methods")).data;
  assert.equal(methods.vnpay.enabled, false);
  assert.equal(JSON.stringify(methods).includes("local-vnpay-test-secret"), false);
  assert.equal(
    (await request("/wallet/topups/online", { amount: "10000", requestKey: randomUUID() })).status,
    503,
  );
});
