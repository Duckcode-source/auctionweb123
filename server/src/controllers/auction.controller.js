import {
    buyNowAuction,
    createSellerAuction,
    cancelSellerAuction,
    getApprovedAuctionById,
    getApprovedAuctions,
    updateSellerAuction,
} from "../services/auction.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { isUuid, parsePagination } from "../utils/request-validation.js";

const AUCTION_STATUSES = new Set(["SCHEDULED", "ACTIVE", "ENDED", "CANCELLED"]);
const SORT_FIELDS = new Set(["endTime", "startTime", "createdAt", "currentPrice"]);
const SORT_ORDERS = new Set(["asc", "desc"]);
const MAX_SEARCH_LENGTH = 200;
const TIMEZONE_ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

const requireAuthenticatedUser = (req, res) => {
    // Auth middleware is expected to attach the authenticated database user as req.user.
    if (!isUuid(req.user?.id)) {
        sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
        return null;
    }
    return { id: req.user.id, role: req.user.role };
};

const parseVndAmount = (value, field, { optional = false, nullable = false } = {}) => {
    if (optional && value === undefined) return { value: undefined };
    if (nullable && value === null) return { value: null };
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
        return { error: `${field} must be a positive whole-number amount in VND.` };
    }
    return { value: String(value) };
};

const parseAuctionMutation = (body, { isCreate }) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { error: "Request body must be a JSON object." };
    }

    const data = {};
    if (isCreate) {
        if (!isUuid(body.productId)) return { error: "productId must be a valid UUID." };
        data.productId = body.productId;
    }

    if (isCreate) {
        const parsed = parseVndAmount(body.startingPrice, "startingPrice");
        if (parsed.error) return { error: parsed.error };
        data.startingPrice = parsed.value;
    }

    if (isCreate || body.customIncrement !== undefined) {
        const parsed = parseVndAmount(body.customIncrement, "customIncrement");
        if (parsed.error) return { error: parsed.error };
        data.customIncrement = parsed.value;
    }

    if (body.buyNowPrice !== undefined) {
        const parsed = parseVndAmount(body.buyNowPrice, "buyNowPrice", { optional: true, nullable: true });
        if (parsed.error) return { error: parsed.error };
        data.buyNowPrice = parsed.value;
    }

    if (body.softCloseSeconds !== undefined) {
        if (typeof body.softCloseSeconds !== "number" || !Number.isInteger(body.softCloseSeconds) || body.softCloseSeconds < 1 || body.softCloseSeconds > 300) {
            return { error: "softCloseSeconds must be an integer between 1 and 300." };
        }
        data.softCloseSeconds = body.softCloseSeconds;
    }

    for (const field of ["startTime", "endTime"]) {
        if (isCreate || body[field] !== undefined) {
            if (typeof body[field] !== "string" || !TIMEZONE_ISO_PATTERN.test(body[field])) {
                return { error: `${field} must be an ISO 8601 timestamp with a timezone.` };
            }
            const date = new Date(body[field]);
            if (Number.isNaN(date.getTime())) return { error: `${field} is not a valid timestamp.` };
            data[field] = date;
        }
    }

    if (!isCreate && Object.keys(data).length === 0) {
        return { error: "At least one editable auction field must be provided." };
    }
    const startTime = data.startTime;
    const endTime = data.endTime;
    if (startTime && endTime && endTime <= startTime) {
        return { error: "endTime must be later than startTime." };
    }

    return { data };
};

const sendAuctionMutationError = (res, error) => {
    if (error === "PRODUCT_NOT_FOUND") return sendError(res, 404, error, "Product not found.");
    if (error === "AUCTION_NOT_FOUND") return sendError(res, 404, error, "Auction not found.");
    if (error === "FORBIDDEN") return sendError(res, 403, error, "You cannot modify this auction.");
    if (error === "PRODUCT_HAS_OPEN_AUCTION") {
        return sendError(res, 409, error, "Product already has a scheduled or active auction.");
    }
    if (error === "AUCTION_LOCKED") {
        return sendError(res, 409, error, "Auction cannot be changed after it starts or receives a bid.");
    }
    if (error === "INVALID_TIME_RANGE") {
        return sendError(res, 400, "BAD_REQUEST", "endTime must be later than startTime.");
    }
    if (error === "INVALID_BUY_NOW_PRICE") {
        return sendError(res, 400, "INVALID_BUY_NOW_PRICE", "buyNowPrice must be greater than startingPrice.");
    }
    return null;
};

const parseAuctionFilters = (query) => {
    const pagination = parsePagination(query);
    if (pagination.error) return pagination;

    let status;
    if (query.status !== undefined) {
        if (typeof query.status !== "string" || !AUCTION_STATUSES.has(query.status)) {
            const error = `status must be one of: ${[...AUCTION_STATUSES].join(", ")}.`;
            return { error, details: { status: error } };
        }
        status = query.status;
    }

    let categoryId;
    if (query.categoryId !== undefined) {
        if (!isUuid(query.categoryId)) {
            const error = "categoryId must be a valid UUID.";
            return { error, details: { categoryId: error } };
        }
        categoryId = query.categoryId;
    }

    let search;
    if (query.search !== undefined) {
        if (typeof query.search !== "string" || query.search.length > MAX_SEARCH_LENGTH) {
            const error = `search must be a string of at most ${MAX_SEARCH_LENGTH} characters.`;
            return { error, details: { search: error } };
        }
        search = query.search.trim() || undefined;
    }

    const sortBy = query.sortBy === undefined ? "endTime" : query.sortBy;
    if (typeof sortBy !== "string" || !SORT_FIELDS.has(sortBy)) {
        const error = `sortBy must be one of: ${[...SORT_FIELDS].join(", ")}.`;
        return { error, details: { sortBy: error } };
    }

    const order = query.order === undefined ? "asc" : query.order;
    if (typeof order !== "string" || !SORT_ORDERS.has(order)) {
        const error = "order must be either asc or desc.";
        return { error, details: { order: error } };
    }

    return { ...pagination, status, categoryId, search, sortBy, order };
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
        return sendError(res, 400, "BAD_REQUEST", input.error, { body: input.error });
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
        return sendError(res, 400, "BAD_REQUEST", input.error, { body: input.error });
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
            return sendError(res, 409, result.error, "Only a future scheduled auction with no bids can be cancelled.");
        }
        return res.status(200).json({ success: true, data: result.auction });
    } catch (error) {
        return sendInternalError(res, error, "cancel auction");
    }
};

export const buyNow = async (req, res) => {
    const user = requireAuthenticatedUser(req, res);
    if (!user) return;
    if (user.role !== "USER") {
        return sendError(res, 403, "FORBIDDEN", "Only regular users can use Buy Now.");
    }

    const { auctionId } = req.params;
    if (!isUuid(auctionId)) {
        return sendError(res, 400, "BAD_REQUEST", "auctionId must be a valid UUID.", {
            auctionId: "Invalid UUID format.",
        });
    }

    try {
        const result = await buyNowAuction(auctionId, user.id);
        if (result.error === "AUCTION_NOT_FOUND") {
            return sendError(res, 404, "AUCTION_NOT_FOUND", "Auction not found.");
        }
        if (result.error === "AUCTION_NOT_OPEN") {
            return sendError(res, 409, result.error, "Auction is not currently open.");
        }
        if (result.error === "SELLER_CANNOT_BUY") {
            return sendError(res, 403, result.error, "You cannot buy your own item.");
        }
        if (result.error === "BUY_NOW_UNAVAILABLE") {
            return sendError(res, 409, result.error, "This auction does not support Buy Now.");
        }
        if (result.error === "INSUFFICIENT_FUNDS") {
            return sendError(res, 409, result.error, "Your wallet balance is insufficient.");
        }
        return res.status(200).json({ success: true, data: result.order });
    } catch (error) {
        return sendInternalError(res, error, "buy now");
    }
};
