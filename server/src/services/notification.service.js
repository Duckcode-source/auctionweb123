/**
 * Điều phối nghiệp vụ thông báo riêng của tài khoản; giao việc đọc/ghi DB cho repository.
 */
import {
  countUserNotifications,
  findUserNotifications,
  setAllUserNotificationsRead,
  setUserNotificationRead,
} from "../repositories/notification.repository.js";
import {
  findNotificationPage,
  readOwnedNotifications,
} from "../repositories/notification.repository.js";

export const getUserNotifications = async (userId, { page, limit, unreadOnly }) => {
  const skip = (page - 1) * limit;
  const filters = { userId, unreadOnly };
  const [items, total] = await Promise.all([
    findUserNotifications({ ...filters, skip, take: limit }),
    countUserNotifications(filters),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const markUserNotificationRead = (userId, notificationId) =>
  setUserNotificationRead(userId, notificationId);

export const markAllUserNotificationsRead = (userId) => setAllUserNotificationsRead(userId);

export const listNotificationPage = (userId, pagination) =>
  findNotificationPage(userId, pagination);
export const readNotifications = async (userId, id) => {
  await readOwnedNotifications(userId, id);
  return { ok: true };
};
