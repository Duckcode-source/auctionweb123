import express from "express";

import { uploadImage } from "../controllers/upload.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { uploadSingleImage } from "../middleware/upload.middleware.js";

const router = express.Router();

router.post("/image", requireAuth, uploadSingleImage, uploadImage);

export default router;
