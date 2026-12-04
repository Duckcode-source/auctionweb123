/**
 * Đọc/ghi PostgreSQL cho đơn mua/bán và thanh toán sau đấu giá; giữ kiểm tra phụ thuộc dữ liệu ở
 * tầng DB.
 */
import prisma from "../config/prisma.js";
import { pool } from "../config/database.js";

const buildWhere = ({ userId, status }) => ({
  ...(status ? { status } : {}),
  OR: [{ buyerId: userId }, { sellerId: userId }],
});

const orderSelection = {
  auction: {
    select: {
      id: true,
      status: true,
      currentPrice: true,
      startTime: true,
      endTime: true,
      product: {
        select: {
          id: true,
          name: true,
          condition: true,
          images: {
            orderBy: { sortOrder: "asc" },
            select: { id: true, imageUrl: true, sortOrder: true },
          },
        },
      },
    },
  },
  buyer: { select: { id: true, fullName: true, avatarUrl: true } },
  seller: { select: { id: true, fullName: true, avatarUrl: true } },
  payments: {
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      paymentMethod: true,
      provider: true,
      amount: true,
      status: true,
      paidAt: true,
      createdAt: true,
    },
  },
};

export const findOrdersForUser = ({ userId, status, skip, take }) =>
  prisma.order.findMany({
    where: buildWhere({ userId, status }),
    include: orderSelection,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
  });

export const countOrdersForUser = (filters) => prisma.order.count({ where: buildWhere(filters) });

export const findOrderForUser = ({ orderId, userId, isAdmin }) =>
  prisma.order.findFirst({
    where: {
      id: orderId,
      ...(!isAdmin ? { OR: [{ buyerId: userId }, { sellerId: userId }] } : {}),
    },
    include: orderSelection,
  });

export const findDetailedOrders = (userId) =>
  pool
    .query(
      `SELECT o.*,p.name,p.condition,(SELECT image_url FROM product_images WHERE product_id=p.id ORDER BY sort_order LIMIT 1) AS image,d.amount AS deposit_amount,d.status AS deposit_status,s.full_name AS seller,b.full_name AS buyer FROM orders o JOIN auctions a ON a.id=o.auction_id JOIN products p ON p.id=a.product_id JOIN users s ON s.id=o.seller_id JOIN users b ON b.id=o.buyer_id LEFT JOIN deposits d ON d.auction_id=o.auction_id AND d.user_id=o.buyer_id WHERE o.buyer_id=$1 OR o.seller_id=$1 ORDER BY o.created_at DESC LIMIT 100`,
      [userId],
    )
    .then((r) => r.rows);
