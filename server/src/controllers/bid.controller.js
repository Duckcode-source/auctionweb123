/**
 * Nhận dữ liệu và trả HTTP cho lịch sử và trả giá theo API gốc; việc kiểm quyền được thực hiện tại
 * route.
 */
import { getApprovedAuctionBidHistory, submitBid } from "../services/bid.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { isUuid, parsePagination } from "../utils/request-validation.js";
import { z } from "zod";
import { endpoint } from "../utils/endpoint.js";
import { uuid, positiveMoney } from "../validators/common.validator.js";
import { submitVerifiedBid } from "../services/bid.service.js";

export const getAuctionBids = async (req, res) => {
  const { auctionId } = req.params;
  if (!isUuid(auctionId)) {
    return sendError(res, 400, "BAD_REQUEST", "auctionId must be a valid UUID.", {
      auctionId: "Invalid UUID format.",
    });
  }

  const pagination = parsePagination(req.query);
  if (pagination.error) {
    return sendError(res, 400, "BAD_REQUEST", pagination.error, pagination.details);
  }

  try {
    const history = await getApprovedAuctionBidHistory(auctionId, pagination);
    if (!history) {
      return sendError(res, 404, "AUCTION_NOT_FOUND", "Auction not found.");
    }

    return res.status(200).json({ success: true, data: history });
  } catch (error) {
    return sendInternalError(res, error, "get auction bid history");
  }
};

export const placeBid = async (req, res) => {
  // Auth middleware is expected to attach the authenticated database user as req.user.
  const bidderId = req.user?.id;
  if (!isUuid(bidderId)) {
    return sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
  }
  if (req.user.role !== "USER") {
    return sendError(res, 403, "FORBIDDEN", "Only regular users can place bids.");
  }

  const { auctionId } = req.params;
  if (!isUuid(auctionId)) {
    return sendError(res, 400, "BAD_REQUEST", "auctionId must be a valid UUID.", {
      auctionId: "Invalid UUID format.",
    });
  }

  const amount = req.body?.amount;
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0) {
    return sendError(
      res,
      400,
      "BAD_REQUEST",
      "amount must be a positive whole-number amount in VND.",
      {
        amount: "Invalid VND amount.",
      },
    );
  }

  try {
    const result = await submitBid(auctionId, bidderId, String(amount));
    if (result.error === "AUCTION_NOT_FOUND") {
      return sendError(res, 404, "AUCTION_NOT_FOUND", "Auction not found.");
    }
    if (result.error === "AUCTION_NOT_OPEN") {
      return sendError(res, 409, result.error, "Auction is not currently open for bidding.");
    }
    if (result.error === "SELLER_CANNOT_BID") {
      return sendError(res, 403, result.error, "A seller cannot bid on their own auction.");
    }
    if (result.error === "BID_TOO_LOW") {
      return sendError(res, 409, result.error, "Bid does not meet the minimum next amount.", {
        minimumAmount: result.minimumAmount,
        currentPrice: result.currentPrice,
      });
    }

    return res.status(201).json({ success: true, data: result });
  } catch (error) {
    return sendInternalError(res, error, "place bid");
  }
};

/**
 * POST /api/auctions/:auctionId/bids: Kiểm tra và ghi một lượt trả giá; chống ghi trùng khi gửi
 * lại.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 * POST /api/bids/auctions/:auctionId: Đường dẫn tương thích để trả giá; vẫn yêu cầu xác minh và
 * cọc.
 * Quyền: Cần đăng nhập; có thể có thêm kiểm tra chủ sở hữu.
 */
export const placeVerifiedBid = endpoint((req) => {
  const input = z.object({ amount: positiveMoney, requestKey: uuid }).parse(req.body);
  return submitVerifiedBid(
    uuid.parse(req.params.auctionId),
    req.user,
    input.amount,
    input.requestKey,
  );
}, 201);
