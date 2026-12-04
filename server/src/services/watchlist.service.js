/**
 * Điều phối nghiệp vụ danh sách phiên người dùng đã lưu; giao việc đọc/ghi DB cho repository.
 */
import {
  countUserWatchlistEntries,
  createUserWatchlistEntry,
  deleteUserWatchlistEntry,
  findUserWatchlistEntries,
  findPublicAuction,
} from "../repositories/watchlist.repository.js";
import { findSavedCatalog, setSavedCatalog } from "../repositories/watchlist.repository.js";

export const getUserWatchlist = async (userId, { page, limit }) => {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    findUserWatchlistEntries({ userId, skip, take: limit }),
    countUserWatchlistEntries(userId),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const addUserWatchlistEntry = async (userId, auctionId) => {
  const auction = await findPublicAuction(auctionId);
  if (!auction) return { error: "AUCTION_NOT_WATCHABLE" };

  try {
    return await createUserWatchlistEntry({ userId, auctionId });
  } catch (error) {
    if (error.code === "P2002") return { error: "ALREADY_WATCHED" };
    throw error;
  }
};

export const removeUserWatchlistEntry = async (userId, auctionId) =>
  deleteUserWatchlistEntry({ userId, auctionId });

export const listSavedCatalog = (userId) => findSavedCatalog(userId);
export const saveCatalog = (userId, input) => setSavedCatalog(userId, input);
