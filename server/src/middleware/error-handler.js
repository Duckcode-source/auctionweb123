/**
 * Chuyển lỗi kiểm tra dữ liệu/nghiệp vụ thành phản hồi HTTP để FE hiển thị.
 */
import { z } from "zod";

export function errorResponse(error) {
  if (error instanceof z.ZodError)
    return {
      status: 422,
      body: { success: false, error: "Dữ liệu không hợp lệ.", details: error.issues },
    };
  if (error.type === "entity.too.large")
    return { status: 413, body: { success: false, error: "Nội dung quá lớn." } };
  if (error.type === "entity.parse.failed" || error instanceof SyntaxError)
    return { status: 400, body: { success: false, error: "JSON không hợp lệ." } };
  if (["23505", "P2002"].includes(error.code))
    return { status: 409, body: { success: false, error: "Dữ liệu hoặc mã yêu cầu đã tồn tại." } };
  if (!error.status) console.error(error);
  return {
    status: error.status || 500,
    body: { success: false, error: error.status ? error.message : "Lỗi hệ thống." },
  };
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const result = errorResponse(error);
  res.status(result.status).json(result.body);
}
