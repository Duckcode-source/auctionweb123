/**
 * Nhận dữ liệu và trả HTTP cho quản lý phiên theo giao diện API MVC gốc; việc kiểm quyền được thực
 * hiện tại route.
 */
import {
  parseAuctionFilters,
  parseAuctionMutation,
} from "../validators/legacy-auction.validator.js";
import {
  createSellerAuction,
  cancelSellerAuction,
  getApprovedAuctionById,
  getApprovedAuctions,
  updateSellerAuction,
} from "../services/auction.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { isUuid } from "../utils/request-validation.js";

const requireAuthenticatedUser = (req, res) => {
  // Auth middleware is expected to attach the authenticated database user as req.user.
  if (!isUuid(req.user?.id)) {
    sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
    return null;
  }
  return { id: req.user.id, role: req.user.role };
};

const sendAuctionMutationError = (res, error) => {
  if (error === "PRODUCT_NOT_FOUND") return sendError(res, 404, error, "Product not found.");
  if (error === "AUCTION_NOT_FOUND") return sendError(res, 404, error, "Auction not found.");
  if (error === "FORBIDDEN") return sendError(res, 403, error, "You cannot modify this auction.");
  if (error === "PRODUCT_HAS_OPEN_AUCTION") {
    return sendError(res, 409, error, "Product already has a scheduled or active auction.");
  }
  if (error === "AUCTION_LOCKED") {
    return sendError(
      res,
      409,
      error,
      "Auction cannot be changed after it starts, receives a deposit or receives a bid.",
    );
  }
  if (error === "INVALID_TIME_RANGE") {
    return sendError(res, 400, "BAD_REQUEST", "endTime must be later than startTime.");
  }
  return null;
};

export const getAuctions = async (req, res) => {
  const filters = parseAuctionFilters(req.query);
  if (filters.error) {
    return sendError(res, 400, "BAD_REQUEST", filters.error, filters.details);
  }

  try {
    const result = await getApprovedAuctions(filters);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return sendInternalError(res, error, "list auctions");
  }
};

export const getAuctionById = async (req, res) => {
  const { auctionId } = req.params;
  if (!isUuid(auctionId)) {
    return sendError(res, 400, "BAD_REQUEST", "auctionId must be a valid UUID.", {
      auctionId: "Invalid UUID format.",
    });
  }

  try {
    const auction = await getApprovedAuctionById(auctionId);
    if (!auction) {
      return sendError(res, 404, "AUCTION_NOT_FOUND", "Auction not found.");
    }

    return res.status(200).json({ success: true, data: auction });
  } catch (error) {
    return sendInternalError(res, error, "get auction");
  }
};

export const createAuction = async (req, res) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;
  if (user.role !== "USER") {
    return sendError(res, 403, "FORBIDDEN", "Only regular users can create auctions.");
  }

  const input = parseAuctionMutation(req.body, { isCreate: true });
  if (input.error) {
    return sendError(res, 400, "BAD_REQUEST", input.error, {
      body: input.error,
    });
  }

  if (input.data.endTime <= input.data.startTime) {
    return sendError(res, 400, "BAD_REQUEST", "endTime must be later than startTime.");
  }
  if (input.data.startTime <= new Date()) {
    return sendError(res, 400, "BAD_REQUEST", "startTime must be in the future.");
  }

  try {
    const result = await createSellerAuction(user.id, input.data);
    const mutationError = sendAuctionMutationError(res, result.error);
    if (mutationError) return mutationError;
    return res.status(201).json({ success: true, data: result.auction });
  } catch (error) {
    return sendInternalError(res, error, "create auction");
  }
};

/**
 * PATCH /api/auctions/:auctionId: Sửa phiên chưa mở và chưa có cọc/bid; đưa về chờ duyệt lại.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const updateAuction = async (req, res) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const { auctionId } = req.params;
  if (!isUuid(auctionId)) {
    return sendError(res, 400, "BAD_REQUEST", "auctionId must be a valid UUID.", {
      auctionId: "Invalid UUID format.",
    });
  }

  const input = parseAuctionMutation(req.body, { isCreate: false });
  if (input.error) {
    return sendError(res, 400, "BAD_REQUEST", input.error, {
      body: input.error,
    });
  }

  try {
    const result = await updateSellerAuction(auctionId, user, input.data);
    const mutationError = sendAuctionMutationError(res, result.error);
    if (mutationError) return mutationError;
    return res.status(200).json({ success: true, data: result.auction });
  } catch (error) {
    return sendInternalError(res, error, "update auction");
  }
};

export const cancelAuction = async (req, res) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const { auctionId } = req.params;
  if (!isUuid(auctionId)) {
    return sendError(res, 400, "BAD_REQUEST", "auctionId must be a valid UUID.", {
      auctionId: "Invalid UUID format.",
    });
  }

  const body = req.body ?? {};
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return sendError(res, 400, "BAD_REQUEST", "Request body must be a JSON object.");
  }
  if (body.reason !== undefined && body.reason !== null && typeof body.reason !== "string") {
    return sendError(res, 400, "BAD_REQUEST", "reason must be a string or null.", {
      reason: "Invalid reason.",
    });
  }

  try {
    const result = await cancelSellerAuction(
      auctionId,
      user.id,
      user.role,
      typeof body.reason === "string" ? body.reason.trim() || null : null,
    );
    const mutationError = sendAuctionMutationError(res, result.error);
    if (mutationError) return mutationError;
    if (result.error === "AUCTION_NOT_CANCELLABLE") {
      return sendError(
        res,
        409,
        result.error,
        "Only a future scheduled auction with no bids can be cancelled.",
      );
    }
    return res.status(200).json({ success: true, data: result.auction });
  } catch (error) {
    return sendInternalError(res, error, "cancel auction");
  }
};
