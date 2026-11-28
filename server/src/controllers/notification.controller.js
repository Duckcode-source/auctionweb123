import {
    getUserNotifications,
    markAllUserNotificationsRead,
    markUserNotificationRead,
} from "../services/notification.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { isUuid, parsePagination } from "../utils/request-validation.js";

const requireAuthenticatedUser = (req, res) => {
    // Auth middleware is expected to attach the authenticated database user as req.user.
    if (!isUuid(req.user?.id)) {
        sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
        return null;
    }
    return req.user.id;
};

export const getNotifications = async (req, res) => {
    const userId = requireAuthenticatedUser(req, res);
    if (!userId) return;

    const pagination = parsePagination(req.query);
    if (pagination.error) {
        return sendError(res, 400, "BAD_REQUEST", pagination.error, pagination.details);
    }

    let unreadOnly = false;
    if (req.query.unreadOnly !== undefined) {
        if (!["true", "false"].includes(req.query.unreadOnly)) {
            return sendError(res, 400, "BAD_REQUEST", "unreadOnly must be true or false.", {
                unreadOnly: "Invalid boolean value.",
            });
        }
        unreadOnly = req.query.unreadOnly === "true";
    }

    try {
        const data = await getUserNotifications(userId, { ...pagination, unreadOnly });
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return sendInternalError(res, error, "list notifications");
    }
};

export const markNotificationRead = async (req, res) => {
    const userId = requireAuthenticatedUser(req, res);
    if (!userId) return;

    const { notificationId } = req.params;
    if (!isUuid(notificationId)) {
        return sendError(res, 400, "BAD_REQUEST", "notificationId must be a valid UUID.", {
            notificationId: "Invalid UUID format.",
        });
    }

    try {
        const notification = await markUserNotificationRead(userId, notificationId);
        if (!notification) {
            return sendError(res, 404, "NOTIFICATION_NOT_FOUND", "Notification not found.");
        }
        return res.status(200).json({ success: true, data: notification });
    } catch (error) {
        return sendInternalError(res, error, "mark notification read");
    }
};

export const markAllNotificationsRead = async (req, res) => {
    const userId = requireAuthenticatedUser(req, res);
    if (!userId) return;

    try {
        const updatedCount = await markAllUserNotificationsRead(userId);
        return res.status(200).json({ success: true, data: { updatedCount } });
    } catch (error) {
        return sendInternalError(res, error, "mark all notifications read");
    }
};
