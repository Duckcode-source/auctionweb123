import express from "express";

import {
    addAuctionToWatchlist,
    getWatchlist,
    removeAuctionFromWatchlist,
} from "../controllers/watchlist.controller.js";

const router = express.Router();

router.get("/", getWatchlist);
router.post("/:auctionId", addAuctionToWatchlist);
router.delete("/:auctionId", removeAuctionFromWatchlist);

export default router;
