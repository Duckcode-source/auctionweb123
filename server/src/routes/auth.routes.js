import express from "express";

import {
    login,
    logout,
    logoutAll,
    me,
    refresh,
    register,
    updateProfile,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);

router.get("/me", requireAuth, me);
router.patch("/me", requireAuth, updateProfile);
router.post("/logout-all", requireAuth, logoutAll);

export default router;
