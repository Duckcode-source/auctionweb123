/**
 * Điều phối nghiệp vụ danh mục sản phẩm; giao việc đọc/ghi DB cho repository.
 */
import {
  countActiveCategories,
  findActiveCategories,
  findActiveCategoryById,
  findCategoryById,
  insertCategory,
  updateCategoryById,
} from "../repositories/category.repository.js";
import { findAllActiveCategories } from "../repositories/category.repository.js";

export const getActiveCategories = async ({ page, limit }) => {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    findActiveCategories({ skip, take: limit }),
    countActiveCategories(),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getActiveCategoryById = (categoryId) => findActiveCategoryById(categoryId);

const createSlug = (value) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u0111\u0110]/g, "d")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

export const createNewCategory = ({ name, description }) => {
  const slug = createSlug(name);
  return insertCategory({ name, slug, description });
};

export const updateExistingCategory = async (categoryId, updates) => {
  const category = await findCategoryById(categoryId);
  if (!category) return null;

  const data = { ...updates };
  if (updates.name !== undefined) data.slug = createSlug(updates.name);
  return updateCategoryById(categoryId, data);
};

export const listCategoryOptions = () => findAllActiveCategories();
