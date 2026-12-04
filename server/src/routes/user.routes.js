/**
 * Định nghĩa API cho hồ sơ tài khoản và thông tin công khai; các route đang mở được tập hợp trong
 * routes/index.js.
 */
import express from "express";
import { getPublicUserProfile } from "../controllers/user.controller.js";

const router = express.Router();

router.get("/:userId", getPublicUserProfile);

export default router;
