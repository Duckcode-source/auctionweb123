import prisma from "../config/prisma.js";

export const findActivePublicUserProfile = (id) =>
    prisma.user.findFirst({
        where: { id, status: "ACTIVE" },
        select: {
            id: true,
            fullName: true,
            avatarUrl: true,
        },
    });
