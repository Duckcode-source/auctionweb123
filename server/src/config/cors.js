/**
 * Đọc danh sách địa chỉ FE được phép gọi API từ biến môi trường.
 */
export const allowedOrigins = (
  process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
