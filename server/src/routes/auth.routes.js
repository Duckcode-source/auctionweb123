/**
 * Định nghĩa API cho đăng ký, đăng nhập và quản lý phiên đăng nhập; các route đang mở được tập hợp
 * trong routes/index.js.
 */
import * as controller from "../controllers/auth.controller.js";

export const endpoints = [
  ["POST", "auth/register", controller.register, "public"],
  ["POST", "auth/login", controller.login, "public"],
  ["GET", "auth/me", controller.me, "user"],
  ["POST", "auth/logout", controller.logout, "user"],
  ["POST", "auth/profile", controller.profile, "user"],
];
