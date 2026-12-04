/**
 * Nhận dữ liệu và trả HTTP cho số dư khả dụng, tiền giữ cọc và sổ giao dịch ví; việc kiểm quyền
 * được thực hiện tại route.
 */
import { z } from "zod";
import { endpoint } from "../utils/endpoint.js";
import { uuid, positiveMoney } from "../validators/common.validator.js";
import * as service from "../services/wallet.service.js";

/**
 * GET /api/wallet: Xem số dư khả dụng, tiền đang giữ và lịch sử ví của chính tài khoản.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const wallet = endpoint((req) => service.getWallet(req.user.id));
/**
 * POST /api/wallet/topups: Nạp tiền giả vào ví khi chế độ nạp demo được bật.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const topup = endpoint(
  (req) =>
    service.topupWallet(
      req.user.id,
      z.object({ amount: positiveMoney, requestKey: uuid }).parse(req.body),
    ),
  201,
);
/**
 * GET /api/me/deposits: Xem các khoản đặt cọc và trạng thái giữ/hoàn/khấu trừ/mất cọc.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const deposits = endpoint((req) => service.getDeposits(req.user.id));
/**
 * GET /api/me/participations: Xem các phiên mà chính tài khoản đã đăng ký cọc.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const participations = endpoint((req) => service.getParticipations(req.user.id));
