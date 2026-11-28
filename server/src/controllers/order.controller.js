import { getOrderDetail, getUserOrders } from "../services/order.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { isUuid, parsePagination } from "../utils/request-validation.js";

const ORDER_STATUSES = new Set(["PENDING_PAYMENT", "PAID", "EXPIRED", "CANCELLED"]);

const requireAuthenticatedUser = (req, res) => {
    // Auth middleware is expected to attach the authenticated database user as req.user.
    if (!isUuid(req.user?.id)) {
        sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
        return null;
    }
    return { id: req.user.id, role: req.user.role };
};

export const getOrders = async (req, res) => {
    const user = requireAuthenticatedUser(req, res);
    if (!user) return;

    const pagination = parsePagination(req.query);
    if (pagination.error) {
        return sendError(res, 400, "BAD_REQUEST", pagination.error, pagination.details);
    }

    let status;
    if (req.query.status !== undefined) {
        if (typeof req.query.status !== "string" || !ORDER_STATUSES.has(req.query.status)) {
            const error = `status must be one of: ${[...ORDER_STATUSES].join(", ")}.`;
            return sendError(res, 400, "BAD_REQUEST", error, { status: error });
        }
        status = req.query.status;
    }

    try {
        const data = await getUserOrders(user.id, { ...pagination, status });
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return sendInternalError(res, error, "list user orders");
    }
};

export const getOrderById = async (req, res) => {
    const user = requireAuthenticatedUser(req, res);
    if (!user) return;

    const { orderId } = req.params;
    if (!isUuid(orderId)) {
        return sendError(res, 400, "BAD_REQUEST", "orderId must be a valid UUID.", {
            orderId: "Invalid UUID format.",
        });
    }

    try {
        const order = await getOrderDetail(orderId, user);
        if (!order) return sendError(res, 404, "ORDER_NOT_FOUND", "Order not found.");
        return res.status(200).json({ success: true, data: order });
    } catch (error) {
        return sendInternalError(res, error, "get order");
    }
};
