/**
 * Tạo lỗi nghiệp vụ kèm mã HTTP để tầng ngoài trả thông báo phù hợp.
 */
export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
