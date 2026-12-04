/**
 * Kiểm thử nghiệp vụ/API với dữ liệu riêng; xem từng tên test để biết điều kiện đang được xác
 * minh.
 */
import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import app from "../src/app.js";
import { routes, matchRoute } from "../src/routes/index.js";
import { pool } from "../src/config/database.js";
import prisma from "../src/config/prisma.js";

let server, base;
test.before(async () => {
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await Promise.all([pool.end(), prisma.$disconnect()]);
});
test("MVC route table has real controllers, explicit permissions and no duplicate endpoints", () => {
  const keys = new Set();
  for (const [method, path, controller, access] of routes) {
    assert.equal(typeof controller, "function", `${method} ${path}`);
    assert.ok(["public", "optional", "user", "admin"].includes(access));
    assert.ok(!keys.has(`${method} ${path}`));
    keys.add(`${method} ${path}`);
  }
  assert.equal(matchRoute("GET", "admin/auctions/pending").params.auctionId, undefined);
});
test("Express adapter uses the same MVC health and original Prisma product controllers", async () => {
  const health = await fetch(base + "/health");
  assert.equal(health.status, 200);
  assert.equal((await health.json()).data.status, "ok");
  const products = await fetch(base + "/products");
  assert.equal(products.status, 200);
  assert.ok(Array.isArray((await products.json()).data.items));
});
test("Express adapter protects legacy and new write routes before controllers", async () => {
  for (const path of [
    "/auctions",
    "/products",
    "/wallet/topups",
    "/bids/auctions/10000000-0000-4000-8000-000000000001",
  ]) {
    const response = await fetch(base + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(response.status, 401, path);
  }
});
test("Express returns consistent JSON errors for invalid bodies and blocked origins", async () => {
  const invalid = await fetch(base + "/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "bad", password: "short" }),
  });
  assert.equal(invalid.status, 422);
  assert.equal((await invalid.json()).success, false);
  const malformed = await fetch(base + "/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(malformed.status, 400);
  assert.equal(typeof (await malformed.json()).error, "string");
  const oversized = await fetch(base + "/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value: "a".repeat(70000) }),
  });
  assert.equal(oversized.status, 413);
  assert.equal(typeof (await oversized.json()).error, "string");
  const forbidden = await fetch(base + "/health", {
    headers: { Origin: "https://untrusted.example" },
  });
  assert.equal(forbidden.status, 403);
  const allowed = await fetch(base + "/health", { headers: { Origin: "http://localhost:5173" } });
  assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173");
});
