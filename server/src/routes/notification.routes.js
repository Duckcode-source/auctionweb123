/**
 * Định nghĩa API cho thông báo riêng của tài khoản; các route đang mở được tập hợp trong
 * routes/index.js.
 */
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "../controllers/notification.controller.js";
import { notificationPage, readNotificationPage } from "../controllers/notification.controller.js";

export const endpoints = [
  ["GET", "notifications", notificationPage, "user"],
  ["POST", "notifications/read", readNotificationPage, "user"],
  ["PATCH", "notifications/read-all", markAllNotificationsRead, "user"],
  ["PATCH", "notifications/:notificationId/read", markNotificationRead, "user"],
];
