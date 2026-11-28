import {
    getAdminAuctionById,
    getAdminPendingAuctions,
    reviewPendingAuction,
} from "../services/auction.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { isUuid, parsePagination } from "../utils/request-validation.js";

const requireAdmin = (req, res) => {
    // Auth middleware is expected to attach the authenticated database user as req.user.
    if (!isUuid(req.user?.id)) {
        sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
        return null;
    }
    if (req.user.role !== "ADMIN") {
        sendError(res, 403, "FORBIDDEN", "Administrator access is required.");
        return null;
    }
    return req.user.id;
};

export const getPendingAuctions = async (req, res) => {
    if (!requireAdmin(req, res)) return;

    const pagination = parsePagination(req.query);
    if (pagination.error) {
        return sendError(res, 400, "BAD_REQUEST", pagination.error, pagination.details);
    }

    try {
        const data = await getAdminPendingAuctions(pagination);
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return sendInternalError(res, error, "list auctions for moderation");
    }
};

export const getAdminAuction = async (req, res) => {
    if (!requireAdmin(req, res)) return;

    const { auctionId } = req.params;
    if (!isUuid(auctionId)) {
        return sendError(res, 400, "BAD_REQUEST", "auctionId must be a valid UUID.", {
            auctionId: "Invalid UUID format.",
        });
    }

    try {
        const auction = await getAdminAuctionById(auctionId);
        if (!auction) return sendError(res, 404, "AUCTION_NOT_FOUND", "Auction not found.");
        return res.status(200).json({ success: true, data: auction });
    } catch (error) {
        return sendInternalError(res, error, "get auction for moderation");
    }
};

export const reviewAuction = async (req, res) => {
    const reviewerId = requireAdmin(req, res);
    if (!reviewerId) return;

    const { auctionId } = req.params;
    if (!isUuid(auctionId)) {
        return sendError(res, 400, "BAD_REQUEST", "auctionId must be a valid UUID.", {
            auctionId: "Invalid UUID format.",
        });
    }

    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return sendError(res, 400, "BAD_REQUEST", "Request body must be a JSON object.");
    }
    if (!["APPROVED", "REJECTED"].includes(body.status)) {
        return sendError(res, 400, "BAD_REQUEST", "status must be APPROVED or REJECTED.", {
            status: "Invalid moderation status.",
        });
    }
    if (body.reason !== undefined && body.reason !== null && typeof body.reason !== "string") {
        return sendError(res, 400, "BAD_REQUEST", "reason must be a string or null.", {
            reason: "Invalid reason.",
        });
    }

    try {
        const result = await reviewPendingAuction(
            auctionId,
            reviewerId,
            body.status,
            typeof body.reason === "string" ? body.reason.trim() || null : null,
        );
        if (result.error === "AUCTION_NOT_FOUND") {
            return sendError(res, 404, result.error, "Auction not found.");
        }
        if (result.error === "AUCTION_NOT_PENDING") {
            return sendError(res, 409, result.error, "Auction is not awaiting moderation.");
        }
        return res.status(200).json({ success: true, data: result.auction });
    } catch (error) {
        return sendInternalError(res, error, "moderate auction");
    }
};
