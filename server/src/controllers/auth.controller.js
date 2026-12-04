import {
    getMe,
    isValidEmail,
    isValidPassword,
    loginUser,
    logoutAllDevices,
    logoutUser,
    refreshSession,
    registerUser,
    updateMe,
} from "../services/auth.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";

const readString = (value, maxLength) => {
    if (typeof value !== "string" || !value.trim()) return { error: "required" };
    if (value.trim().length > maxLength) return { error: "too_long" };
    return { value: value.trim() };
};

export const register = async (req, res) => {
    const body = req.body ?? {};
    if (typeof body !== "object" || Array.isArray(body)) {
        return sendError(res, 400, "BAD_REQUEST", "Request body must be a JSON object.");
    }

    const fullName = readString(body.fullName, 150);
    if (fullName.error) {
        return sendError(res, 400, "BAD_REQUEST", "fullName is required and must be at most 150 characters.", { fullName: fullName.error });
    }
    if (!isValidEmail(body.email)) {
        return sendError(res, 400, "BAD_REQUEST", "A valid email address is required.", { email: "Invalid email." });
    }
    if (!isValidPassword(body.password)) {
        return sendError(res, 400, "BAD_REQUEST", "Password must be between 8 and 128 characters.", { password: "Invalid password." });
    }
    if (body.phone !== undefined && body.phone !== null && body.phone !== "" && (typeof body.phone !== "string" || body.phone.trim().length > 32)) {
        return sendError(res, 400, "BAD_REQUEST", "phone must be a string of at most 32 characters.", { phone: "Invalid phone." });
    }

    try {
        const result = await registerUser({
            email: body.email,
            password: body.password,
            fullName: fullName.value,
            phone: typeof body.phone === "string" ? body.phone.trim() || null : null,
        });
        if (result.error === "EMAIL_TAKEN") {
            return sendError(res, 409, "EMAIL_TAKEN", "An account with this email already exists.");
        }
        if (result.error === "PHONE_TAKEN") {
            return sendError(res, 409, "PHONE_TAKEN", "An account with this phone number already exists.");
        }
        return res.status(201).json({ success: true, data: result });
    } catch (error) {
        return sendInternalError(res, error, "register user");
    }
};

export const login = async (req, res) => {
    const body = req.body ?? {};
    if (typeof body !== "object" || Array.isArray(body)) {
        return sendError(res, 400, "BAD_REQUEST", "Request body must be a JSON object.");
    }
    if (!isValidEmail(body.email) || typeof body.password !== "string" || !body.password) {
        return sendError(res, 400, "BAD_REQUEST", "A valid email and password are required.");
    }

    try {
        const result = await loginUser({ email: body.email, password: body.password });
        if (result.error === "INVALID_CREDENTIALS") {
            return sendError(res, 401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
        }
        if (result.error === "ACCOUNT_BANNED") {
            return sendError(res, 403, "ACCOUNT_BANNED", "Your account has been suspended.");
        }
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        return sendInternalError(res, error, "login user");
    }
};

export const refresh = async (req, res) => {
    const { refreshToken } = req.body ?? {};
    if (typeof refreshToken !== "string" || !refreshToken) {
        return sendError(res, 400, "BAD_REQUEST", "refreshToken is required.");
    }

    try {
        const result = await refreshSession(refreshToken);
        if (result.error === "INVALID_REFRESH_TOKEN") {
            return sendError(res, 401, "INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired.");
        }
        if (result.error === "ACCOUNT_BANNED") {
            return sendError(res, 403, "ACCOUNT_BANNED", "Your account has been suspended.");
        }
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        return sendInternalError(res, error, "refresh session");
    }
};

export const logout = async (req, res) => {
    const { refreshToken } = req.body ?? {};
    try {
        await logoutUser(typeof refreshToken === "string" ? refreshToken : null);
        return res.status(200).json({ success: true, data: { loggedOut: true } });
    } catch (error) {
        return sendInternalError(res, error, "logout user");
    }
};

export const logoutAll = async (req, res) => {
    try {
        await logoutAllDevices(req.user.id);
        return res.status(200).json({ success: true, data: { loggedOut: true } });
    } catch (error) {
        return sendInternalError(res, error, "logout all sessions");
    }
};

export const me = async (req, res) => {
    try {
        const user = await getMe(req.user.id);
        if (!user) return sendError(res, 404, "USER_NOT_FOUND", "User not found.");
        return res.status(200).json({ success: true, data: user });
    } catch (error) {
        return sendInternalError(res, error, "get current user");
    }
};

export const updateProfile = async (req, res) => {
    const body = req.body ?? {};
    if (typeof body !== "object" || Array.isArray(body)) {
        return sendError(res, 400, "BAD_REQUEST", "Request body must be a JSON object.");
    }

    const updates = {};
    if (body.fullName !== undefined) {
        const fullName = readString(body.fullName, 150);
        if (fullName.error) {
            return sendError(res, 400, "BAD_REQUEST", "fullName must be a non-empty string of at most 150 characters.");
        }
        updates.fullName = fullName.value;
    }
    if (body.phone !== undefined) {
        if (body.phone !== null && (typeof body.phone !== "string" || body.phone.trim().length > 32)) {
            return sendError(res, 400, "BAD_REQUEST", "phone must be a string of at most 32 characters or null.");
        }
        updates.phone = typeof body.phone === "string" ? body.phone.trim() || null : null;
    }
    if (body.avatarUrl !== undefined) {
        if (body.avatarUrl !== null && (typeof body.avatarUrl !== "string" || body.avatarUrl.length > 2000)) {
            return sendError(res, 400, "BAD_REQUEST", "avatarUrl must be a string or null.");
        }
        updates.avatarUrl = body.avatarUrl || null;
    }

    try {
        const result = await updateMe(req.user.id, updates);
        if (result.error === "PHONE_TAKEN") {
            return sendError(res, 409, "PHONE_TAKEN", "An account with this phone number already exists.");
        }
        return res.status(200).json({ success: true, data: result.user });
    } catch (error) {
        return sendInternalError(res, error, "update profile");
    }
};
