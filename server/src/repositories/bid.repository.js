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

const lockUser = (tx, userId) =>
    tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`;

const creditInline = async (tx, { userId, amount, type, description, referenceId, status = "COMPLETED" }) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { balance: true } });
    if (!user) throw new Error(`User ${userId} not found during wallet credit.`);
    const balanceAfter = (BigInt(user.balance.toString()) + BigInt(amount)).toString();
    await tx.user.update({ where: { id: userId }, data: { balance: balanceAfter } });
    await tx.walletTransaction.create({
        data: {
            userId,
            type,
            amount,
            balanceAfter,
            status,
            description: description ?? null,
            referenceId: referenceId ?? null,
        },
    });
    return balanceAfter;
};

const debitInline = async (tx, { userId, amount, type, description, referenceId, status = "COMPLETED" }) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { balance: true } });
    if (!user) throw new Error(`User ${userId} not found during wallet debit.`);
    const balanceAfter = (BigInt(user.balance.toString()) - BigInt(amount)).toString();
    if (BigInt(balanceAfter) < 0n) return { error: "INSUFFICIENT_FUNDS" };
    await tx.user.update({ where: { id: userId }, data: { balance: balanceAfter } });
    await tx.walletTransaction.create({
        data: {
            userId,
            type,
            amount: (-BigInt(amount)).toString(),
            balanceAfter,
            status,
            description: description ?? null,
            referenceId: referenceId ?? null,
        },
    });
    return { balanceAfter };
};

export const placeBidAtomically = ({ auctionId, bidderId, amount }) =>
    prisma.$transaction(async (tx) => {
        // 1. Lock the auction row to serialise concurrent bids (anti race condition).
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
                softCloseSeconds: true,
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

        // 2. Lock the bidder row and check they have enough wallet balance.
        await lockUser(tx, bidderId);
        const bidder = await tx.user.findUnique({
            where: { id: bidderId },
            select: { balance: true },
        });
        if (BigInt(bidder.balance.toString()) < BigInt(amount)) {
            return { error: "INSUFFICIENT_FUNDS" };
        }

        const previousBid = await tx.bid.findFirst({
            where: { auctionId },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            select: { id: true, bidderId: true, amount: true },
        });

        // 3. Create the bid, then hold (khóa cọc) the bid amount from the bidder.
        const bid = await tx.bid.create({
            data: { auctionId, bidderId, amount },
            select: {
                id: true,
                amount: true,
                createdAt: true,
                bidder: { select: { id: true, fullName: true, avatarUrl: true } },
            },
        });

        await debitInline(tx, {
            userId: bidderId,
            amount,
            type: "HOLD",
            description: "Deposit held for auction bid",
            referenceId: bid.id,
            status: "HELD",
        });

        // 4. Release (nhả cọc) the previous highest bidder's deposit.
        if (previousBid) {
            await creditInline(tx, {
                userId: previousBid.bidderId,
                amount: previousBid.amount.toString(),
                type: "RELEASE",
                description: "Deposit released after being outbid",
                referenceId: previousBid.id,
            });
            await tx.walletTransaction.updateMany({
                where: { referenceId: previousBid.id, type: "HOLD", status: "HELD" },
                data: { status: "RELEASED" },
            });
            if (previousBid.bidderId !== bidderId) {
                await tx.notification.create({
                    data: {
                        userId: previousBid.bidderId,
                        type: "OUTBID",
                        title: "You've been outbid",
                        content: "Someone placed a higher bid than yours.",
                        data: { auctionId },
                    },
                });
            }
        }

        // 5. Soft-close (anti sniping): extend the clock on a bid in the final seconds.
        let newEndTime = auction.endTime;
        const softCloseWindowMs = auction.softCloseSeconds * 1000;
        if (now.getTime() >= auction.endTime.getTime() - softCloseWindowMs) {
            newEndTime = new Date(now.getTime() + softCloseWindowMs);
        }

        const updatedAuction = await tx.auction.update({
            where: { id: auctionId },
            data: { currentPrice: amount, endTime: newEndTime },
            select: { currentPrice: true, endTime: true },
        });

        const bidCount = await tx.bid.count({ where: { auctionId } });

        return {
            bid,
            currentPrice: updatedAuction.currentPrice.toString(),
            endTime: updatedAuction.endTime.toISOString(),
            minimumAmount: minimumAmount.toString(),
            bidCount,
            previousBidderId: previousBid ? previousBid.bidderId : null,
        };
    });
