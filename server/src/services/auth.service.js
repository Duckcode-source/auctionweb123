import {
    createRefreshToken,
    createUser,
    findRefreshTokenByHash,
    findUserByEmail,
    findUserById,
    findUserByPhone,
    revokeAllRefreshTokensForUser,
    revokeRefreshTokenById,
    updateUserRecord,
} from "../repositories/auth.repository.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import {
    decodeRefreshToken,
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken,
} from "../utils/jwt.js";
import { hashToken } from "../utils/token-hash.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toSafeUser = (user) => ({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: user.role,
    status: user.status,
    balance: user.balance.toString(),
});

const issueTokenPair = async (user) => {
    const accessToken = signAccessToken({ sub: user.id, role: user.role });
    const refreshToken = signRefreshToken({ sub: user.id });

    const payload = decodeRefreshToken(refreshToken);
    await createRefreshToken({
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(payload.exp * 1000),
    });

    return { accessToken, refreshToken, user: toSafeUser(user) };
};

export const registerUser = async ({ email, password, fullName, phone }) => {
    const normalizedEmail = email.toLowerCase();
    const existing = await findUserByEmail(normalizedEmail);
    if (existing) return { error: "EMAIL_TAKEN" };

    if (phone) {
        const phoneOwner = await findUserByPhone(phone);
        if (phoneOwner) return { error: "PHONE_TAKEN" };
    }

    const passwordHash = await hashPassword(password);
    const user = await createUser({
        email: normalizedEmail,
        passwordHash,
        fullName,
        phone: phone || null,
    });

    return issueTokenPair(user);
};

export const loginUser = async ({ email, password }) => {
    const user = await findUserByEmail(email.toLowerCase());
    if (!user) return { error: "INVALID_CREDENTIALS" };
    if (user.status !== "ACTIVE") return { error: "ACCOUNT_BANNED" };
    if (!user.passwordHash) return { error: "INVALID_CREDENTIALS" };

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) return { error: "INVALID_CREDENTIALS" };

    return issueTokenPair(user);
};

export const refreshSession = async (refreshToken) => {
    let payload;
    try {
        payload = verifyRefreshToken(refreshToken);
    } catch {
        return { error: "INVALID_REFRESH_TOKEN" };
    }

    const stored = await findRefreshTokenByHash(hashToken(refreshToken));
    if (!stored || stored.revokedAt || stored.expiresAt <= new Date()) {
        return { error: "INVALID_REFRESH_TOKEN" };
    }

    const user = await findUserById(payload.sub);
    if (!user || user.status !== "ACTIVE") return { error: "ACCOUNT_BANNED" };

    // Rotate: revoke the presented token, issue a fresh pair.
    await revokeRefreshTokenById(stored.id);
    return issueTokenPair(user);
};

export const logoutUser = async (refreshToken) => {
    if (!refreshToken) return { revoked: false };
    const stored = await findRefreshTokenByHash(hashToken(refreshToken));
    if (!stored) return { revoked: false };
    await revokeRefreshTokenById(stored.id);
    return { revoked: true };
};

export const logoutAllDevices = async (userId) => {
    await revokeAllRefreshTokensForUser(userId);
    return { revoked: true };
};

export const getMe = async (userId) => {
    const user = await findUserById(userId);
    return user ? toSafeUser(user) : null;
};

export const updateMe = async (userId, { fullName, phone, avatarUrl }) => {
    const data = {};
    if (fullName !== undefined) data.fullName = fullName;
    if (phone !== undefined) data.phone = phone || null;
    if (avatarUrl !== undefined) data.avatarUrl = avatarUrl || null;

    if (Object.keys(data).length === 0) {
        const user = await findUserById(userId);
        return { user: toSafeUser(user) };
    }

    try {
        const user = await updateUserRecord(userId, data);
        return { user: toSafeUser(user) };
    } catch (error) {
        if (error.code === "P2002") return { error: "PHONE_TAKEN" };
        throw error;
    }
};

export const isValidEmail = (value) =>
    typeof value === "string" && value.length <= 320 && EMAIL_PATTERN.test(value);

export const isValidPassword = (value) =>
    typeof value === "string" && value.length >= 8 && value.length <= 128;
