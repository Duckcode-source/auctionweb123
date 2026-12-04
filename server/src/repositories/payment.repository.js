/**
 * Đọc/ghi PostgreSQL cho chứng từ thanh toán đơn; giữ kiểm tra phụ thuộc dữ liệu ở tầng DB.
 */
import prisma from "../config/prisma.js";

export const findPaymentForUser = ({ paymentId, userId, isAdmin }) =>
  prisma.payment.findFirst({
    where: {
      id: paymentId,
      ...(!isAdmin
        ? {
            order: {
              is: { OR: [{ buyerId: userId }, { sellerId: userId }] },
            },
          }
        : {}),
    },
    select: {
      id: true,
      orderId: true,
      paymentMethod: true,
      provider: true,
      amount: true,
      status: true,
      paidAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
