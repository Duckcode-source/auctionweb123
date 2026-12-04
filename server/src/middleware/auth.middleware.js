import prisma from "../config/prisma.js";
import { verifyAccessToken } from "../utils/jwt.js";
import { sendError } from "../utils/api-response.js";

const readBearerToken = (req) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) return null;
    const token = header.slice(7).trim();
    return token || null;
};

const loadUser = (userId) =>
    prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            avatarUrl: true,
            role: true,
            status: true,
            balance: true,
        },
    });

export const optionalAuth = async (req, _res, next) => {
    const token = readBearerToken(req);
    if (!token) return next();

    try {
        const payload = verifyAccessToken(token);
        const user = await loadUser(payload.sub);
        if (user && user.status === "ACTIVE") req.user = user;
    } catch {
        // Invalid/expired token simply means "not authenticated".
    }
    return next();
};

export const requireAuth = async (req, res, next) => {
    if (req.user) return next();

    const token = readBearerToken(req);
    if (!token) {
        return sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
    }

    try {
        const payload = verifyAccessToken(token);
        const user = await loadUser(payload.sub);
        if (!user) {
            return sendError(res, 401, "UNAUTHORIZED", "Authentication is required.");
        }
        if (user.status !== "ACTIVE") {
            return sendError(res, 403, "ACCOUNT_BANNED", "Your account has been suspended.");
        }
        req.user = user;
        return next();
    } catch {
        return sendError(res, 401, "TOKEN_EXPIRED", "Your session has expired. Please sign in again.");
    }
};

export const requireAdmin = (req, res, next) => {
    if (req.user?.role !== "ADMIN") {
        return sendError(res, 403, "FORBIDDEN", "Administrator access is required.");
    }
    return next();
};

export const requireUser = (req, res, next) => {
    if (req.user?.role !== "USER") {
        return sendError(res, 403, "FORBIDDEN", "This action is only available to regular users.");
    }
    return next();
};
