/**
 * Chuyển tiếp các import cũ sang module hiện tại trong src, tránh lặp lại logic nghiệp vụ.
 */
export { hashPassword, verifyPassword, tokenHash } from "../src/utils/password.js";
export { session, authenticate } from "../src/services/auth.service.js";
