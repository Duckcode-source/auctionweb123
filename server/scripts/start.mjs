/**
 * Chọn chế độ chạy production rồi khởi động server Express.
 */
process.env.NODE_ENV = "production";
await import("../src/server.js");
