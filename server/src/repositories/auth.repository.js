import prisma from "../config/prisma.js";

const authUserSelection = {
    id: true,
    email: true,
    passwordHash: true,
    fullName: true,
    phone: true,
    avatarUrl: true,
    role: true,
    status: true,
    balance: true,
};

export const findUserByEmail = (email) =>
    prisma.user.findUnique({ where: { email }, select: authUserSelection });

export const findUserById = (id) =>
    prisma.user.findUnique({ where: { id }, select: authUserSelection });

export const findUserByPhone = (phone) =>
    prisma.user.findUnique({ where: { phone }, select: { id: true } });

export const createUser = (data) =>
    prisma.user.create({ data, select: authUserSelection });

export const createRefreshToken = ({ userId, tokenHash, expiresAt }) =>
    prisma.refreshToken.create({ data: { userId, tokenHash, expiresAt } });

export const findRefreshTokenByHash = (tokenHash) =>
    prisma.refreshToken.findUnique({ where: { tokenHash } });

export const revokeRefreshTokenById = (id) =>
    prisma.refreshToken.update({
        where: { id },
        data: { revokedAt: new Date() },
    });

export const revokeAllRefreshTokensForUser = (userId) =>
    prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
    });

export const updateUserRecord = (id, data) =>
    prisma.user.update({ where: { id }, data, select: authUserSelection });
