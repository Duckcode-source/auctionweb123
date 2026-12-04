import express from "express";

import {
    getAdminAuction,
    getDashboardStats,
    getPendingAuctions,
    getUsers,
    reviewAuction,
    updateUserStatus,
} from "../controllers/admin.controller.js";

const router = express.Router();

router.get("/stats", getDashboardStats);
router.get("/users", getUsers);
router.patch("/users/:userId/status", updateUserStatus);
router.get("/auctions/pending", getPendingAuctions);
router.get("/auctions/:auctionId", getAdminAuction);
router.patch("/auctions/:auctionId/moderation", reviewAuction);

export default router;
