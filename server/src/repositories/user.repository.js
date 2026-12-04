/**
 * Đọc/ghi PostgreSQL cho hồ sơ tài khoản và thông tin công khai; giữ kiểm tra phụ thuộc dữ liệu ở
 * tầng DB.
 */
import prisma from "../config/prisma.js";

export const findActivePublicUserProfile = (id) =>
  prisma.user.findFirst({
    where: { id, status: "ACTIVE" },
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
    },
  });
