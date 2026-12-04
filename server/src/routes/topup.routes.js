/**
 * Định nghĩa API cho yêu cầu nạp VNPAY Sandbox và kết quả xác minh từ cổng; các route đang mở được
 * tập hợp trong routes/index.js.
 */
import * as controller from "../controllers/topup.controller.js";

export const endpoints = [
  ["GET", "wallet/payment-methods", controller.methods, "user"],
  ["GET", "wallet/topups/online", controller.list, "user"],
  ["POST", "wallet/topups/online", controller.create, "user"],
  ["GET", "wallet/topups/online/:topupId", controller.detail, "user"],
  ["GET", "payments/vnpay/ipn", controller.ipn, "public"],
  ["GET", "payments/vnpay/return", controller.returned, "public"],
  ["GET", "admin/topups", controller.adminList, "admin"],
];
