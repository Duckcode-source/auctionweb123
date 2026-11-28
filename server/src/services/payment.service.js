import { findPaymentForUser } from "../repositories/payment.repository.js";

export const getPaymentStatusForUser = (paymentId, user) =>
    findPaymentForUser({ paymentId, userId: user.id, isAdmin: user.role === "ADMIN" });
