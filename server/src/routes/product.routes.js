/**
 * Định nghĩa API cho thông tin, ảnh và quyền chỉnh sửa sản phẩm; các route đang mở được tập hợp
 * trong routes/index.js.
 */
import express from "express";
import {
  createProduct,
  getProductById,
  getProducts,
  updateProduct,
} from "../controllers/product.controller.js";

const router = express.Router();

router.get("/", getProducts);
router.post("/", createProduct);
router.get("/:productId", getProductById);
router.patch("/:productId", updateProduct);

export default router;
