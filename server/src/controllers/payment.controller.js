/**
 * Nhận dữ liệu và trả HTTP cho chứng từ thanh toán đơn; việc kiểm quyền được thực hiện tại route.
 */
import { getPaymentStatusForUser } from "../services/payment.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { isUuid } from "../utils/request-validation.js";

const requireAuthenticatedUser = (req, res) => {
  // Auth middleware is expected to attach the authenticated database user as req.user.
  if (!isUuid(req.user?.id)) {
    sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
    return null;
  }
  return { id: req.user.id, role: req.user.role };
};

/**
 * GET /api/payments/:paymentId: Xem chứng từ thanh toán nếu có quyền truy cập.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const getPaymentById = async (req, res) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const { paymentId } = req.params;
  if (!isUuid(paymentId)) {
    return sendError(res, 400, "BAD_REQUEST", "paymentId must be a valid UUID.", {
      paymentId: "Invalid UUID format.",
    });
  }

  try {
    const payment = await getPaymentStatusForUser(paymentId, user);
    if (!payment) return sendError(res, 404, "PAYMENT_NOT_FOUND", "Payment not found.");
    return res.status(200).json({ success: true, data: payment });
  } catch (error) {
    return sendInternalError(res, error, "get payment status");
  }
};
