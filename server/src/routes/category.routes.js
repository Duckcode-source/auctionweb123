import express from "express";

import {
    createCategory,
    getCategories,
    getCategoryById,
    updateCategory,
} from "../controllers/category.controller.js";

const router = express.Router();

router.get("/", getCategories);
router.post("/", createCategory);
router.get("/:categoryId", getCategoryById);
router.patch("/:categoryId", updateCategory);

export default router;
