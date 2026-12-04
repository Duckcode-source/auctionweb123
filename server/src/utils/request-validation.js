/**
 * Đọc UUID và phân trang an toàn cho các API MVC gốc.
 */
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const MAX_OFFSET = 2_147_483_647;

export const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const parsePositiveInteger = (value, field, fallback, max = Number.MAX_SAFE_INTEGER) => {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return { error: `${field} must be a positive integer.` };
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > max) {
    return { error: `${field} must be at most ${max}.` };
  }

  return parsed;
};

/**
 * Đọc page/limit với giới hạn hợp lệ, tránh truy vấn offset quá lớn.
 */
export const parsePagination = (query) => {
  const page = parsePositiveInteger(query.page, "page", DEFAULT_PAGE);
  const limit = parsePositiveInteger(query.limit, "limit", DEFAULT_LIMIT, MAX_LIMIT);

  if (typeof page !== "number") return { error: page.error, details: { page: page.error } };
  if (typeof limit !== "number") return { error: limit.error, details: { limit: limit.error } };

  if ((page - 1) * limit > MAX_OFFSET) {
    const error = `page and limit cannot produce an offset greater than ${MAX_OFFSET}.`;
    return { error, details: { page: error } };
  }

  return { page, limit };
};
