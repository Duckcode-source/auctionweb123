/**
 * Đọc/ghi PostgreSQL cho thông báo riêng của tài khoản; giữ kiểm tra phụ thuộc dữ liệu ở tầng DB.
 */
import prisma from "../config/prisma.js";
import { pool, one } from "../config/database.js";

const buildWhere = ({ userId, unreadOnly }) => ({
  userId,
  ...(unreadOnly ? { readAt: null } : {}),
});

export const findUserNotifications = ({ userId, unreadOnly, skip, take }) =>
  prisma.notification.findMany({
    where: buildWhere({ userId, unreadOnly }),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
  });

export const countUserNotifications = (filters) =>
  prisma.notification.count({ where: buildWhere(filters) });

export const setUserNotificationRead = async (userId, notificationId) => {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });
  if (!notification) return null;
  if (notification.readAt) return notification;

  return prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });
};

export const setAllUserNotificationsRead = async (userId) => {
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return result.count;
};

export async function findNotificationPage(userId, { page, limit }) {
  const counts = await one(
    pool,
    "SELECT count(*)::int AS total,count(*) FILTER(WHERE read_at IS NULL)::int AS unread FROM notifications WHERE user_id=$1",
    [userId],
  );
  return {
    ...counts,
    items: (
      await pool.query(
        "SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC,id DESC LIMIT $2 OFFSET $3",
        [userId, limit, (page - 1) * limit],
      )
    ).rows,
    pagination: { page, limit, total: counts.total, totalPages: Math.ceil(counts.total / limit) },
  };
}
export const readOwnedNotifications = (userId, id) =>
  pool.query(
    "UPDATE notifications SET read_at=coalesce(read_at,now()) WHERE user_id=$1 AND ($2::uuid IS NULL OR id=$2)",
    [userId, id || null],
  );
