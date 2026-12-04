/**
 * Điều phối nghiệp vụ yêu cầu nạp VNPAY Sandbox và kết quả xác minh từ cổng; giao việc đọc/ghi DB
 * cho repository.
 */
import * as repository from "../repositories/topup.repository.js";
import { configuration, requireConfiguration, verify } from "../payments/vnpay.js";
import { fail } from "../utils/domain-error.js";

export const paymentMethods = () => ({
  demo: { enabled: process.env.ENABLE_DEMO_TOPUP === "true" },
  vnpay: {
    enabled: configuration().ready,
    environment: "SANDBOX",
    minimum: "5000",
    maximum: "100000000",
    reason: configuration().ready ? null : "Chưa cấu hình merchant VNPAY Sandbox trên máy chủ.",
  },
});
export const listTopups = (userId) => repository.findTopups(userId);
export const getTopup = (id, user) => repository.findOwnedTopup(id, user);
export const listAdminTopups = () => repository.findAdminTopups();
export async function createTopup(userId, input, ip) {
  if (BigInt(input.amount) < 5000n || BigInt(input.amount) > 100000000n)
    fail(422, "Số tiền qua VNPAY từ 5.000 đến 100.000.000 VND.");
  return repository.createOnlineTopup(userId, input, ip, requireConfiguration());
}
/**
 * Kiểm chữ ký, merchant và số tiền trước khi xử lý IPN; trả đúng mã phản hồi cổng thanh toán.
 */
export async function handleIpn(params) {
  const config = configuration();
  if (!config.ready) return { RspCode: "99", Message: "Merchant not configured" };
  if (!verify(params, config.secret) || params.vnp_TmnCode !== config.merchant)
    return { RspCode: "97", Message: "Invalid signature" };
  if (
    !/^\d{2}$/.test(params.vnp_ResponseCode || "") ||
    !/^\d{2}$/.test(params.vnp_TransactionStatus || "") ||
    (params.vnp_BankCode?.length || 0) > 30
  )
    return { RspCode: "99", Message: "Invalid response fields" };
  if (params.vnp_CurrCode && params.vnp_CurrCode !== "VND")
    return { RspCode: "04", Message: "Invalid currency" };
  try {
    return await repository.processVerifiedIpn(params);
  } catch (error) {
    console.error("VNPAY IPN failed:", error.code || error.message);
    return { RspCode: "99", Message: "Internal processing error" };
  }
}
/**
 * Kiểm dữ liệu quay về và tạo URL trang ví; không ghi giao dịch tiền ở luồng trình duyệt.
 */
export async function returnDestination(params) {
  const config = configuration(),
    target = new URL("/profile", config.frontend);
  target.searchParams.set("tab", "wallet");
  if (!config.ready || !verify(params, config.secret) || params.vnp_TmnCode !== config.merchant) {
    target.searchParams.set("payment", "invalid-signature");
    return target.toString();
  }
  const topup = await repository.findByMerchantRef(params.vnp_TxnRef);
  if (topup) target.searchParams.set("topup", topup.id);
  if (/^\d{2}$/.test(params.vnp_ResponseCode || ""))
    target.searchParams.set("response", params.vnp_ResponseCode);
  target.searchParams.set("payment", topup ? "returned" : "not-found");
  return target.toString();
}
