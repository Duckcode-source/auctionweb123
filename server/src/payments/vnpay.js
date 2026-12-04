/**
 * Tạo URL VNPAY Sandbox và kiểm tra chữ ký; không tự quyết định cộng ví.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { fail } from "../utils/domain-error.js";

export const VNPAY_SANDBOX_URL = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
export function configuration() {
  const merchant = process.env.VNPAY_TMN_CODE?.trim(),
    secret = process.env.VNPAY_HASH_SECRET?.trim();
  const returnUrl =
    process.env.VNPAY_RETURN_URL || "http://localhost:5000/api/payments/vnpay/return";
  const frontend = process.env.FRONTEND_URL || "http://127.0.0.1:5173";
  return { merchant, secret, returnUrl, frontend, ready: !!merchant && !!secret };
}
export function requireConfiguration() {
  const config = configuration();
  if (!config.ready) fail(503, "VNPAY Sandbox chưa được cấu hình mã merchant và khóa bí mật.");
  return config;
}
const encode = (value) => encodeURIComponent(value).replace(/%20/g, "+");
export function canonical(params) {
  return Object.keys(params)
    .filter(
      (key) => key.startsWith("vnp_") && !["vnp_SecureHash", "vnp_SecureHashType"].includes(key),
    )
    .sort()
    .map((key) => `${encode(key)}=${encode(String(params[key]))}`)
    .join("&");
}
export const signature = (params, secret) =>
  createHmac("sha512", secret).update(canonical(params), "utf8").digest("hex");
/**
 * Kiểm chữ ký HMAC bằng so sánh an toàn trước khi tin dữ liệu do cổng gửi.
 */
export function verify(params, secret) {
  if (
    !secret ||
    Object.keys(params).length > 40 ||
    !Object.entries(params).every(
      ([key, value]) => key.startsWith("vnp_") && typeof value === "string" && value.length <= 2048,
    )
  )
    return false;
  const supplied = params.vnp_SecureHash;
  if (!/^[0-9a-f]{128}$/i.test(supplied || "")) return false;
  return timingSafeEqual(
    Buffer.from(supplied, "hex"),
    Buffer.from(signature(params, secret), "hex"),
  );
}
export function vietnamTime(date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((item) => [item.type, item.value]));
  return ["year", "month", "day", "hour", "minute", "second"].map((key) => values[key]).join("");
}
/**
 * Tạo tham số thanh toán VNPAY Sandbox, đổi VND sang đơn vị cổng yêu cầu và ký URL.
 */
export function checkout({ id, amount, createdAt, expiresAt, ip }, config) {
  const ref = id.replaceAll("-", "");
  const params = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: config.merchant,
    vnp_Amount: (BigInt(amount) * 100n).toString(),
    vnp_CurrCode: "VND",
    vnp_TxnRef: ref,
    vnp_OrderInfo: `Nap vi dau gia ${ref}`,
    vnp_OrderType: "other",
    vnp_Locale: "vn",
    vnp_ReturnUrl: config.returnUrl,
    vnp_IpAddr: ip === "::1" ? "127.0.0.1" : ip?.replace(/^::ffff:/, "") || "127.0.0.1",
    vnp_CreateDate: vietnamTime(createdAt),
    vnp_ExpireDate: vietnamTime(expiresAt),
  };
  return {
    merchantRef: ref,
    checkoutUrl: `${VNPAY_SANDBOX_URL}?${canonical(params)}&vnp_SecureHash=${signature(params, config.secret)}`,
  };
}
