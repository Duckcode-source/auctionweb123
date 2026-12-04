import express from "express";

import {
    buyNow,
    cancelAuction,
    createAuction,
    getAuctionById,
    getAuctions,
    updateAuction,
} from "../controllers/auction.controller.js";

const router = express.Router();

router.get("/", getAuctions);
router.post("/", createAuction);
router.get("/:auctionId", getAuctionById);
router.patch("/:auctionId", updateAuction);
router.patch("/:auctionId/cancel", cancelAuction);
router.post("/:auctionId/buy-now", buyNow);

export default router;
