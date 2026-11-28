import express from "express";

import { getAuctionBids, placeBid } from "../controllers/bid.controller.js";

const router = express.Router();

router.get("/auctions/:auctionId", getAuctionBids);
router.post("/auctions/:auctionId", placeBid);

export default router;
