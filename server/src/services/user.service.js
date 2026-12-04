/**
 * Điều phối nghiệp vụ hồ sơ tài khoản và thông tin công khai; giao việc đọc/ghi DB cho repository.
 */
import { findActivePublicUserProfile } from "../repositories/user.repository.js";

export const getActivePublicUserProfile = (userId) => findActivePublicUserProfile(userId);
