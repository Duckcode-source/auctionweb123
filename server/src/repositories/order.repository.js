import prisma from "../config/prisma.js";

const buildWhere = ({ userId, status }) => ({
    ...(status ? { status } : {}),
    OR: [{ buyerId: userId }, { sellerId: userId }],
});

const orderSelection = {
    auction: {
        select: {
            id: true,
            status: true,
            currentPrice: true,
            startTime: true,
            endTime: true,
            product: {
                select: {
                    id: true,
                    name: true,
                    condition: true,
                    images: {
                        orderBy: { sortOrder: "asc" },
                        select: { id: true, imageUrl: true, sortOrder: true },
                    },
                },
            },
        },
    },
    buyer: { select: { id: true, fullName: true, avatarUrl: true } },
    seller: { select: { id: true, fullName: true, avatarUrl: true } },
    payments: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
            id: true,
            paymentMethod: true,
            provider: true,
            amount: true,
            status: true,
            paidAt: true,
            createdAt: true,
        },
    },
};

export const findOrdersForUser = ({ userId, status, skip, take }) =>
    prisma.order.findMany({
        where: buildWhere({ userId, status }),
        include: orderSelection,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take,
    });

export const countOrdersForUser = (filters) =>
    prisma.order.count({ where: buildWhere(filters) });

export const findOrderForUser = ({ orderId, userId, isAdmin }) =>
    prisma.order.findFirst({
        where: {
            id: orderId,
            ...(!isAdmin ? { OR: [{ buyerId: userId }, { sellerId: userId }] } : {}),
        },
        include: orderSelection,
    });
