/**
 * Định nghĩa API cho danh sách phiên người dùng đã lưu; các route đang mở được tập hợp trong
 * routes/index.js.
 */
import {
  addAuctionToWatchlist,
  removeAuctionFromWatchlist,
} from "../controllers/watchlist.controller.js";
import { savedCatalog, saveCatalogEntry } from "../controllers/watchlist.controller.js";

export const endpoints = [
  ["GET", "watchlist", savedCatalog, "user"],
  ["POST", "watchlist", saveCatalogEntry, "user"],
  ["POST", "watchlist/:auctionId", addAuctionToWatchlist, "user"],
  ["DELETE", "watchlist/:auctionId", removeAuctionFromWatchlist, "user"],
];
