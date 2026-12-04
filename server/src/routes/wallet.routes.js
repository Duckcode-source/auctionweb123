import express from "express";

import {
    deposit,
    getMyWallet,
    listTransactions,
} from "../controllers/wallet.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", getMyWallet);
router.get("/transactions", listTransactions);
router.post("/deposit", deposit);

export default router;
