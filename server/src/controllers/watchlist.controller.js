/**
 * Nhận dữ liệu và trả HTTP cho danh sách phiên người dùng đã lưu; việc kiểm quyền được thực hiện
 * tại route.
 */
import {
  addUserWatchlistEntry,
  getUserWatchlist,
  removeUserWatchlistEntry,
} from "../services/watchlist.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { isUuid, parsePagination } from "../utils/request-validation.js";
import { z } from "zod";
import { endpoint } from "../utils/endpoint.js";
import { uuid } from "../validators/common.validator.js";
import { listSavedCatalog, saveCatalog } from "../services/watchlist.service.js";

const getAuthenticatedUserId = (req) => {
  // Auth middleware is expected to attach the authenticated database user as req.user.id.
  const userId = req.user?.id;
  return isUuid(userId) ? userId : null;
};

const requireAuthenticatedUser = (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) {
    sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
    return null;
  }
  return userId;
};

export const getWatchlist = async (req, res) => {
  const userId = requireAuthenticatedUser(req, res);
  if (!userId) return;

  const pagination = parsePagination(req.query);
  if (pagination.error) {
    return sendError(res, 400, "BAD_REQUEST", pagination.error, pagination.details);
  }

  try {
    const data = await getUserWatchlist(userId, pagination);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendInternalError(res, error, "get user watchlist");
  }
};

/**
 * POST /api/watchlist/:auctionId: Đường dẫn tương thích để thêm một phiên vào danh sách lưu.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const addAuctionToWatchlist = async (req, res) => {
  const userId = requireAuthenticatedUser(req, res);
  if (!userId) return;

  const { auctionId } = req.params;
  if (!isUuid(auctionId)) {
    return sendError(res, 400, "BAD_REQUEST", "auctionId must be a valid UUID.", {
      auctionId: "Invalid UUID format.",
    });
  }

  try {
    const item = await addUserWatchlistEntry(userId, auctionId);
    if (item.error === "AUCTION_NOT_WATCHABLE") {
      return sendError(res, 404, "AUCTION_NOT_FOUND", "Auction not found.");
    }
    if (item.error === "ALREADY_WATCHED") {
      return sendError(res, 409, "ALREADY_WATCHED", "Auction is already in the watchlist.");
    }

    return res.status(201).json({ success: true, data: item });
  } catch (error) {
    return sendInternalError(res, error, "add auction to watchlist");
  }
};

/**
 * DELETE /api/watchlist/:auctionId: Bỏ lưu một phiên khỏi danh sách của chính tài khoản.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const removeAuctionFromWatchlist = async (req, res) => {
  const userId = requireAuthenticatedUser(req, res);
  if (!userId) return;

  const { auctionId } = req.params;
  if (!isUuid(auctionId)) {
    return sendError(res, 400, "BAD_REQUEST", "auctionId must be a valid UUID.", {
      auctionId: "Invalid UUID format.",
    });
  }

  try {
    const removed = await removeUserWatchlistEntry(userId, auctionId);
    if (!removed) {
      return sendError(res, 404, "WATCHLIST_ITEM_NOT_FOUND", "Watchlist item not found.");
    }

    return res.status(204).end();
  } catch (error) {
    return sendInternalError(res, error, "remove auction from watchlist");
  }
};

/**
 * GET /api/watchlist: Xem danh sách phiên mà chính tài khoản đã lưu.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const savedCatalog = endpoint((req) => listSavedCatalog(req.user.id));
/**
 * POST /api/watchlist: Thêm/bỏ lưu một phiên bằng auctionId và saved.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const saveCatalogEntry = endpoint((req) =>
  saveCatalog(req.user.id, z.object({ auctionId: uuid, saved: z.boolean() }).parse(req.body)),
);
