import express from "express";

import {
    getAdminAuction,
    getPendingAuctions,
    reviewAuction,
} from "../controllers/admin.controller.js";

const router = express.Router();

router.get("/auctions/pending", getPendingAuctions);
router.get("/auctions/:auctionId", getAdminAuction);
router.patch("/auctions/:auctionId/moderation", reviewAuction);

export default router;
