/**
 * Các hàm trả JSON thành công/lỗi cho controller MVC gốc.
 */
export const sendError = (res, status, code, message, details) =>
  res.status(status).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });

export const sendInternalError = (res, error, operation) => {
  console.error(`Failed to ${operation}:`, error);
  return sendError(res, 500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred.");
};
