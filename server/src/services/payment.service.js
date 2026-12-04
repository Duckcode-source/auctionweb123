/**
 * Điều phối nghiệp vụ chứng từ thanh toán đơn; giao việc đọc/ghi DB cho repository.
 */
import { findPaymentForUser } from "../repositories/payment.repository.js";

export const getPaymentStatusForUser = (paymentId, user) =>
  findPaymentForUser({ paymentId, userId: user.id, isAdmin: user.role === "ADMIN" });
