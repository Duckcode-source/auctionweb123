import prisma from "../config/prisma.js";

export const findApprovedAuctionForBidHistory = (id) =>
    prisma.auction.findFirst({
        where: {
            id,
            approvalStatus: "APPROVED",
            product: {
                is: { category: { isActive: true } },
            },
        },
        select: { id: true },
    });

export const findBidsForAuction = ({ auctionId, skip, take }) =>
    prisma.bid.findMany({
        where: { auctionId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take,
        select: {
            id: true,
            amount: true,
            createdAt: true,
            bidder: {
                select: { id: true, fullName: true, avatarUrl: true },
            },
        },
    });

export const countBidsForAuction = (auctionId) =>
    prisma.bid.count({ where: { auctionId } });

export const placeBidAtomically = ({ auctionId, bidderId, amount }) =>
    prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "auctions" WHERE "id" = ${auctionId}::uuid FOR UPDATE`;

        const auction = await tx.auction.findUnique({
            where: { id: auctionId },
            select: {
                id: true,
                status: true,
                approvalStatus: true,
                startTime: true,
                endTime: true,
                currentPrice: true,
                customIncrement: true,
                product: { select: { sellerId: true } },
            },
        });
        if (!auction) return { error: "AUCTION_NOT_FOUND" };

        const [clock] = await tx.$queryRaw`
            SELECT floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint AS now_ms
        `;
        const now = new Date(Number(clock.now_ms));
        if (
            auction.status !== "ACTIVE" ||
            auction.approvalStatus !== "APPROVED" ||
            auction.startTime > now ||
            auction.endTime <= now
        ) {
            return { error: "AUCTION_NOT_OPEN" };
        }
        if (auction.product.sellerId === bidderId) return { error: "SELLER_CANNOT_BID" };

        const minimumAmount = BigInt(auction.currentPrice.toString()) + BigInt(auction.customIncrement.toString());
        if (BigInt(amount) < minimumAmount) {
            return {
                error: "BID_TOO_LOW",
                minimumAmount: minimumAmount.toString(),
                currentPrice: auction.currentPrice.toString(),
            };
        }

        const bid = await tx.bid.create({
            data: { auctionId, bidderId, amount },
            select: {
                id: true,
                amount: true,
                createdAt: true,
                bidder: { select: { id: true, fullName: true, avatarUrl: true } },
            },
        });
        const updatedAuction = await tx.auction.update({
            where: { id: auctionId },
            data: { currentPrice: amount },
            select: { currentPrice: true },
        });
        const bidCount = await tx.bid.count({ where: { auctionId } });

        return {
            bid,
            currentPrice: updatedAuction.currentPrice,
            bidCount,
        };
    });
