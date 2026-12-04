/**
 * Nhận dữ liệu và trả HTTP cho yêu cầu nạp VNPAY Sandbox và kết quả xác minh từ cổng; việc kiểm
 * quyền được thực hiện tại route.
 */
import { z } from "zod";
import { endpoint } from "../utils/endpoint.js";
import { uuid, positiveMoney } from "../validators/common.validator.js";
import * as service from "../services/topup.service.js";

/**
 * GET /api/wallet/payment-methods: Cho biết nạp demo và VNPAY Sandbox đã được bật/cấu hình hay
 * chưa.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const methods = endpoint(() => service.paymentMethods());
/**
 * GET /api/wallet/topups/online: Xem 100 yêu cầu nạp online gần nhất của chính tài khoản.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const list = endpoint((req) => service.listTopups(req.user.id));
/**
 * GET /api/wallet/topups/online/:topupId: Xem chi tiết yêu cầu nạp nếu là chủ sở hữu hoặc quản trị
 * viên.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const detail = endpoint((req) => service.getTopup(uuid.parse(req.params.topupId), req.user));
/**
 * POST /api/wallet/topups/online: Tạo yêu cầu nạp VNPAY Sandbox và trả đường dẫn thanh toán đã ký.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const create = endpoint(
  (req) =>
    service.createTopup(
      req.user.id,
      z.object({ amount: positiveMoney, requestKey: uuid }).parse(req.body),
      req.ip,
    ),
  201,
);
/**
 * GET /api/payments/vnpay/ipn: Nhận IPN; kiểm chữ ký và số tiền trước khi cộng ví trong giao dịch
 * DB.
 * Quyền: Không cần đăng nhập.
 */
export const ipn = async (req, res) => res.status(200).json(await service.handleIpn(req.query));
/**
 * GET /api/payments/vnpay/return: Nhận trình duyệt quay về từ cổng, điều hướng về ví; không cộng
 * tiền.
 * Quyền: Không cần đăng nhập.
 */
export const returned = async (req, res) =>
  res.redirect(303, await service.returnDestination(req.query));
/**
 * GET /api/admin/topups: Xem 200 yêu cầu nạp online gần nhất để đối chiếu.
 * Quyền: Chỉ quản trị viên.
 */
export const adminList = endpoint(() => service.listAdminTopups());
