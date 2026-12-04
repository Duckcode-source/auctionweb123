/**
 * Định nghĩa API cho số dư khả dụng, tiền giữ cọc và sổ giao dịch ví; các route đang mở được tập
 * hợp trong routes/index.js.
 */
import * as controller from "../controllers/wallet.controller.js";

export const endpoints = [
  ["GET", "wallet", controller.wallet, "user"],
  ["POST", "wallet/topups", controller.topup, "user"],
  ["GET", "me/deposits", controller.deposits, "user"],
  ["GET", "me/participations", controller.participations, "user"],
];
