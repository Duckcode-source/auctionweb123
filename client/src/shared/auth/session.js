/**
 * Đọc/lưu phiên đăng nhập trong sessionStorage của tab; không tự thay đổi quyền người dùng.
 */
const sessionKey = "auction-session";
export function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(sessionKey) || "null");
  } catch {
    return null;
  }
}
export function saveSession(value) {
  if (value) sessionStorage.setItem(sessionKey, JSON.stringify(value));
  else sessionStorage.removeItem(sessionKey);
}
