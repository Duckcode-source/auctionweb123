/**
 * Tập hợp lời gọi API cho thông báo của tài khoản; component và hook không phải lặp lại địa chỉ
 * HTTP.
 */
import { api } from "../../shared/api/client.js";

export const notificationApi = {
  list: (page) => api("notifications?page=" + page + "&limit=10"),
  read: (item) => api("notifications/read", item ? { id: item.id } : {}),
};
