/**
 * Tập hợp lời gọi API cho đăng nhập/đăng ký; component và hook không phải lặp lại địa chỉ HTTP.
 */
import { api } from "../../shared/api/client.js";

/**
 * Xác định tài khoản từ bearer token và kiểm tra quyền quản trị khi được yêu cầu.
 */
export const authenticate = (signup, input) => api(signup ? "auth/register" : "auth/login", input);
