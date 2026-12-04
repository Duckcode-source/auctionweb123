/**
 * Nhận dữ liệu và trả HTTP cho danh mục sản phẩm; việc kiểm quyền được thực hiện tại route.
 */
import {
  createNewCategory,
  getActiveCategories,
  getActiveCategoryById,
  updateExistingCategory,
} from "../services/category.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { isUuid, parsePagination } from "../utils/request-validation.js";
import { endpoint } from "../utils/endpoint.js";
import { listCategoryOptions } from "../services/category.service.js";

const requireAdmin = (req, res) => {
  // Auth middleware is expected to attach the authenticated database user as req.user.
  if (!isUuid(req.user?.id)) {
    sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
    return false;
  }
  if (req.user.role !== "ADMIN") {
    sendError(res, 403, "FORBIDDEN", "Administrator access is required.");
    return false;
  }
  return true;
};

const parseCategoryInput = (body, { requireName }) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  if (requireName && (typeof body.name !== "string" || !body.name.trim())) {
    return { error: "name is required." };
  }
  if (!requireName && body.name === undefined && body.description === undefined) {
    return { error: "At least one of name or description must be provided." };
  }
  if (body.name !== undefined && (typeof body.name !== "string" || !body.name.trim())) {
    return { error: "name must be a non-empty string." };
  }
  if (typeof body.name === "string" && !/[\p{L}\p{N}]/u.test(body.name)) {
    return { error: "name must include at least one letter or number." };
  }
  if (typeof body.name === "string" && body.name.trim().length > 120) {
    return { error: "name must be at most 120 characters." };
  }
  if (
    body.description !== undefined &&
    body.description !== null &&
    typeof body.description !== "string"
  ) {
    return { error: "description must be a string or null." };
  }

  return {
    data: {
      ...(body.name !== undefined ? { name: body.name.trim() } : {}),
      ...(body.description !== undefined
        ? { description: body.description === null ? null : body.description.trim() }
        : {}),
    },
  };
};

const sendCategoryWriteError = (res, error, operation) => {
  if (error.code === "P2002") {
    return sendError(
      res,
      409,
      "CATEGORY_SLUG_CONFLICT",
      "A category with this name already exists.",
    );
  }
  return sendInternalError(res, error, operation);
};

export const getCategories = async (req, res) => {
  const pagination = parsePagination(req.query);
  if (pagination.error) {
    return sendError(res, 400, "BAD_REQUEST", pagination.error, pagination.details);
  }

  try {
    const result = await getActiveCategories(pagination);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return sendInternalError(res, error, "list");
  }
};

/**
 * GET /api/categories/:categoryId: Xem chi tiết một danh mục.
 * Quyền: Không cần đăng nhập.
 */
export const getCategoryById = async (req, res) => {
  const { categoryId } = req.params;

  if (!isUuid(categoryId)) {
    return sendError(res, 400, "BAD_REQUEST", "categoryId must be a valid UUID.", {
      categoryId: "Invalid UUID format.",
    });
  }

  try {
    const category = await getActiveCategoryById(categoryId);
    if (!category) {
      return sendError(res, 404, "CATEGORY_NOT_FOUND", "Category not found.");
    }

    return res.status(200).json({ success: true, data: category });
  } catch (error) {
    return sendInternalError(res, error, "get");
  }
};

/**
 * POST /api/categories: Quản trị viên tạo danh mục sản phẩm.
 * Quyền: Chỉ quản trị viên.
 */
export const createCategory = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const input = parseCategoryInput(req.body, { requireName: true });
  if (input.error) {
    return sendError(res, 400, "BAD_REQUEST", input.error, { body: input.error });
  }

  try {
    const category = await createNewCategory(input.data);
    return res.status(201).json({ success: true, data: category });
  } catch (error) {
    return sendCategoryWriteError(res, error, "create category");
  }
};

/**
 * PATCH /api/categories/:categoryId: Quản trị viên cập nhật danh mục.
 * Quyền: Chỉ quản trị viên.
 */
export const updateCategory = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const { categoryId } = req.params;
  if (!isUuid(categoryId)) {
    return sendError(res, 400, "BAD_REQUEST", "categoryId must be a valid UUID.", {
      categoryId: "Invalid UUID format.",
    });
  }

  const input = parseCategoryInput(req.body, { requireName: false });
  if (input.error) {
    return sendError(res, 400, "BAD_REQUEST", input.error, { body: input.error });
  }

  try {
    const category = await updateExistingCategory(categoryId, input.data);
    if (!category) {
      return sendError(res, 404, "CATEGORY_NOT_FOUND", "Category not found.");
    }
    return res.status(200).json({ success: true, data: category });
  } catch (error) {
    return sendCategoryWriteError(res, error, "update category");
  }
};

/**
 * GET /api/categories: Lấy danh mục đang dùng cho form và bộ lọc.
 * Quyền: Không cần đăng nhập.
 */
export const categoryOptions = endpoint(() => listCategoryOptions());
