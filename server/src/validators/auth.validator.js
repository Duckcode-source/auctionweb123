/**
 * Kiểm tra dữ liệu email, mật khẩu và tên trong luồng tài khoản.
 */
import { z } from "zod";

export const credentials = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(320)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(128),
  fullName: z.string().trim().min(2).max(150).optional(),
});
