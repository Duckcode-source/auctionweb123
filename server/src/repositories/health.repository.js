/**
 * Đọc/ghi PostgreSQL cho kiểm tra API và kết nối DB; giữ kiểm tra phụ thuộc dữ liệu ở tầng DB.
 */
import { pool } from "../config/database.js";

export const checkDatabase = () => pool.query("SELECT 1");
