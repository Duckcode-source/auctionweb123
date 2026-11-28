import prisma from "../config/prisma.js";

const watchlistSelection = {
    auction: {
        select: {
            id: true,
            status: true,
            approvalStatus: true,
            currentPrice: true,
            startTime: true,
            endTime: true,
            _count: { select: { bids: true } },
            product: {
                select: {
                    id: true,
                    name: true,
                    condition: true,
                    category: { select: { id: true, name: true, slug: true } },
                    images: {
                        orderBy: { sortOrder: "asc" },
                        select: { id: true, imageUrl: true, sortOrder: true },
                    },
                },
            },
        },
    },
};

export const findUserWatchlistEntries = ({ userId, skip, take }) =>
    prisma.watchlist.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { auctionId: "asc" }],
        skip,
        take,
        select: {
            userId: true,
            auctionId: true,
            createdAt: true,
            ...watchlistSelection,
        },
    });

export const countUserWatchlistEntries = (userId) =>
    prisma.watchlist.count({ where: { userId } });

export const findPublicAuction = (id) =>
    prisma.auction.findFirst({
        where: {
            id,
            approvalStatus: "APPROVED",
            product: { is: { category: { isActive: true } } },
        },
        select: { id: true },
    });

export const createUserWatchlistEntry = ({ userId, auctionId }) =>
    prisma.watchlist.create({
        data: { userId, auctionId },
        select: {
            userId: true,
            auctionId: true,
            createdAt: true,
        },
    });

export const deleteUserWatchlistEntry = async ({ userId, auctionId }) => {
    const result = await prisma.watchlist.deleteMany({
        where: { userId, auctionId },
    });
    return result.count === 1;
};
