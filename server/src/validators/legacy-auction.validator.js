/**
 * Giữ hợp đồng kiểm tra input của API tạo/sửa phiên MVC gốc.
 */
import { isUuid, parsePagination } from "../utils/request-validation.js";

const AUCTION_STATUSES = new Set(["SCHEDULED", "ACTIVE", "ENDED", "CANCELLED"]);
const SORT_FIELDS = new Set(["endTime", "startTime", "createdAt", "currentPrice"]);
const SORT_ORDERS = new Set(["asc", "desc"]);
const MAX_SEARCH_LENGTH = 200;
const TIMEZONE_ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

const parseVndAmount = (value, field, { optional = false, nullable = false } = {}) => {
  if (optional && value === undefined) return { value: undefined };
  if (nullable && value === null) return { value: null };
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    return { error: `${field} must be a positive whole-number amount in VND.` };
  }
  return { value: String(value) };
};

/**
 * Đọc và kiểm tra input tạo/sửa phiên theo hợp đồng API MVC ban đầu.
 */
export const parseAuctionMutation = (body, { isCreate }) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  const data = {};
  if (isCreate) {
    if (!isUuid(body.productId)) return { error: "productId must be a valid UUID." };
    data.productId = body.productId;
  }

  if (isCreate) {
    const parsed = parseVndAmount(body.startingPrice, "startingPrice");
    if (parsed.error) return { error: parsed.error };
    data.startingPrice = parsed.value;
  }

  if (isCreate || body.customIncrement !== undefined) {
    const parsed = parseVndAmount(body.customIncrement, "customIncrement");
    if (parsed.error) return { error: parsed.error };
    data.customIncrement = parsed.value;
  }

  for (const field of ["startTime", "endTime"]) {
    if (isCreate || body[field] !== undefined) {
      if (typeof body[field] !== "string" || !TIMEZONE_ISO_PATTERN.test(body[field])) {
        return {
          error: `${field} must be an ISO 8601 timestamp with a timezone.`,
        };
      }
      const date = new Date(body[field]);
      if (Number.isNaN(date.getTime())) return { error: `${field} is not a valid timestamp.` };
      data[field] = date;
    }
  }

  if (!isCreate && Object.keys(data).length === 0) {
    return { error: "At least one editable auction field must be provided." };
  }
  const startTime = data.startTime;
  const endTime = data.endTime;
  if (startTime && endTime && endTime <= startTime) {
    return { error: "endTime must be later than startTime." };
  }

  return { data };
};

/**
 * Kiểm bộ lọc danh sách phiên để giới hạn kiểu, độ dài và cách sắp xếp.
 */
export const parseAuctionFilters = (query) => {
  const pagination = parsePagination(query);
  if (pagination.error) return pagination;

  let status;
  if (query.status !== undefined) {
    if (typeof query.status !== "string" || !AUCTION_STATUSES.has(query.status)) {
      const error = `status must be one of: ${[...AUCTION_STATUSES].join(", ")}.`;
      return { error, details: { status: error } };
    }
    status = query.status;
  }

  let categoryId;
  if (query.categoryId !== undefined) {
    if (!isUuid(query.categoryId)) {
      const error = "categoryId must be a valid UUID.";
      return { error, details: { categoryId: error } };
    }
    categoryId = query.categoryId;
  }

  let search;
  if (query.search !== undefined) {
    if (typeof query.search !== "string" || query.search.length > MAX_SEARCH_LENGTH) {
      const error = `search must be a string of at most ${MAX_SEARCH_LENGTH} characters.`;
      return { error, details: { search: error } };
    }
    search = query.search.trim() || undefined;
  }

  const sortBy = query.sortBy === undefined ? "endTime" : query.sortBy;
  if (typeof sortBy !== "string" || !SORT_FIELDS.has(sortBy)) {
    const error = `sortBy must be one of: ${[...SORT_FIELDS].join(", ")}.`;
    return { error, details: { sortBy: error } };
  }

  const order = query.order === undefined ? "asc" : query.order;
  if (typeof order !== "string" || !SORT_ORDERS.has(order)) {
    const error = "order must be either asc or desc.";
    return { error, details: { order: error } };
  }

  return { ...pagination, status, categoryId, search, sortBy, order };
};
