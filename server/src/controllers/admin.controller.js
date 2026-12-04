import {
    getAdminAuctionById,
    getAdminPendingAuctions,
    reviewPendingAuction,
} from "../services/auction.service.js";
import { countUsers, findUsers, getStats, setUserStatus } from "../repositories/admin.repository.js";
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

export const getUsers = async (req, res) => {
    if (!requireAdmin(req, res)) return;

    const pagination = parsePagination(req.query);
    if (pagination.error) {
        return sendError(res, 400, "BAD_REQUEST", pagination.error, pagination.details);
    }

    let search;
    if (req.query.search !== undefined) {
        if (typeof req.query.search !== "string" || req.query.search.length > 200) {
            return sendError(res, 400, "BAD_REQUEST", "search must be a string of at most 200 characters.");
        }
        search = req.query.search.trim() || undefined;
    }

    try {
        const skip = (pagination.page - 1) * pagination.limit;
        const [items, total] = await Promise.all([
            findUsers({ skip, take: pagination.limit, search }),
            countUsers(search),
        ]);
        return res.status(200).json({
            success: true,
            data: {
                items: items.map((user) => ({ ...user, balance: user.balance.toString() })),
                pagination: {
                    page: pagination.page,
                    limit: pagination.limit,
                    total,
                    totalPages: Math.ceil(total / pagination.limit),
                },
            },
        });
    } catch (error) {
        return sendInternalError(res, error, "list users for admin");
    }
};

export const updateUserStatus = async (req, res) => {
    if (!requireAdmin(req, res)) return;

    const { userId } = req.params;
    if (!isUuid(userId)) {
        return sendError(res, 400, "BAD_REQUEST", "userId must be a valid UUID.", {
            userId: "Invalid UUID format.",
        });
    }

    const { status } = req.body ?? {};
    if (!["ACTIVE", "BANNED"].includes(status)) {
        return sendError(res, 400, "BAD_REQUEST", "status must be ACTIVE or BANNED.", {
            status: "Invalid status.",
        });
    }

    try {
        const user = await setUserStatus(userId, status);
        return res.status(200).json({
            success: true,
            data: { ...user, balance: user.balance.toString() },
        });
    } catch (error) {
        if (error.code === "P2025") {
            return sendError(res, 404, "USER_NOT_FOUND", "User not found.");
        }
        return sendInternalError(res, error, "update user status");
    }
};

export const getDashboardStats = async (req, res) => {
    if (!requireAdmin(req, res)) return;

    try {
        const stats = await getStats();
        return res.status(200).json({ success: true, data: stats });
    } catch (error) {
        return sendInternalError(res, error, "get admin stats");
    }
};
