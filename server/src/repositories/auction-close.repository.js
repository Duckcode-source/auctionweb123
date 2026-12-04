import prisma from "../config/prisma.js";

const lockAuctionRow = (tx, auctionId) =>
    tx.$queryRaw`SELECT "id" FROM "auctions" WHERE "id" = ${auctionId}::uuid FOR UPDATE`;

const lockUserRow = (tx, userId) =>
    tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`;

const currentTime = async (tx) => {
    const [clock] = await tx.$queryRaw`
        SELECT floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint AS now_ms
    `;
    return new Date(Number(clock.now_ms));
};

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
};

const debitInline = async (tx, { userId, amount, type, description, referenceId }) => {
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
            status: "COMPLETED",
            description: description ?? null,
            referenceId: referenceId ?? null,
        },
    });
    return { balanceAfter };
};

const notify = async (tx, { userId, type, title, content, data }) =>
    tx.notification.create({
        data: { userId, type, title, content, data: data ?? null },
    });

// Buyer's funds are already secured (settled HOLD or fresh CHARGE).
// Create the fulfilled order, record the payment and credit the seller.
const createFulfilledOrder = async (tx, { auctionId, buyerId, sellerId, amount }) => {
    const order = await tx.order.create({
        data: {
            auctionId,
            buyerId,
            sellerId,
            totalAmount: amount,
            status: "PAID",
        },
    });
    await tx.payment.create({
        data: {
            orderId: order.id,
            paymentMethod: "WALLET",
            provider: "INTERNAL",
            amount,
            status: "SUCCESS",
            paidAt: new Date(),
        },
    });
    await creditInline(tx, {
        userId: sellerId,
        amount,
        type: "SALE_CREDIT",
        description: "Auction sale proceeds",
        referenceId: order.id,
    });
    return order;
};

// Normal close: the winning bid already has a HELD deposit, so we settle it
// (no balance movement) and fulfil the order.
export const settleAuctionWinner = ({ auctionId }) =>
    prisma.$transaction(async (tx) => {
        await lockAuctionRow(tx, auctionId);
        const auction = await tx.auction.findUnique({
            where: { id: auctionId },
            select: {
                id: true,
                status: true,
                endTime: true,
                product: { select: { sellerId: true, name: true } },
            },
        });
        if (!auction) return { error: "AUCTION_NOT_FOUND" };
        if (auction.status !== "ACTIVE") return { error: "AUCTION_NOT_OPEN" };

        const now = await currentTime(tx);
        if (auction.endTime > now) return { error: "AUCTION_NOT_DUE" };

        const winningBid = await tx.bid.findFirst({
            where: { auctionId },
            orderBy: [{ amount: "desc" }, { createdAt: "asc" }, { id: "asc" }],
            select: { id: true, bidderId: true, amount: true },
        });

        if (winningBid) {
            await lockUserRow(tx, winningBid.bidderId);
            await tx.walletTransaction.updateMany({
                where: { referenceId: winningBid.id, type: "HOLD", status: "HELD" },
                data: { status: "SETTLED" },
            });
            await createFulfilledOrder(tx, {
                auctionId,
                buyerId: winningBid.bidderId,
                sellerId: auction.product.sellerId,
                amount: winningBid.amount.toString(),
            });
            await notify(tx, {
                userId: winningBid.bidderId,
                type: "AUCTION_WON",
                title: "You won an auction",
                content: `You won "${auction.product.name}".`,
                data: { auctionId },
            });
            await notify(tx, {
                userId: auction.product.sellerId,
                type: "AUCTION_SOLD",
                title: "Your item sold",
                content: `"${auction.product.name}" has been sold.`,
                data: { auctionId },
            });
        }

        const updated = await tx.auction.update({
            where: { id: auctionId },
            data: { status: "ENDED", winnerId: winningBid ? winningBid.bidderId : null },
        });
        await tx.auctionStatusHistory.create({
            data: { auctionId, fromStatus: "ACTIVE", toStatus: "ENDED", reason: "Auction closed by scheduler" },
        });

        return {
            auctionId,
            winnerId: updated.winnerId,
            amount: winningBid ? winningBid.amount.toString() : null,
        };
    });

// Buy Now: buyer pays the fixed price immediately, auction ends instantly.
export const buyNowAtomically = ({ auctionId, buyerId }) =>
    prisma.$transaction(async (tx) => {
        await lockAuctionRow(tx, auctionId);
        const auction = await tx.auction.findUnique({
            where: { id: auctionId },
            select: {
                id: true,
                status: true,
                approvalStatus: true,
                startTime: true,
                endTime: true,
                buyNowPrice: true,
                product: { select: { sellerId: true, name: true } },
            },
        });
        if (!auction) return { error: "AUCTION_NOT_FOUND" };

        const now = await currentTime(tx);
        if (
            auction.status !== "ACTIVE" ||
            auction.approvalStatus !== "APPROVED" ||
            auction.startTime > now ||
            auction.endTime <= now
        ) {
            return { error: "AUCTION_NOT_OPEN" };
        }
        if (auction.product.sellerId === buyerId) return { error: "SELLER_CANNOT_BUY" };
        if (!auction.buyNowPrice) return { error: "BUY_NOW_UNAVAILABLE" };

        const amount = auction.buyNowPrice.toString();

        await lockUserRow(tx, buyerId);
        const buyer = await tx.user.findUnique({
            where: { id: buyerId },
            select: { balance: true },
        });
        if (BigInt(buyer.balance.toString()) < BigInt(amount)) {
            return { error: "INSUFFICIENT_FUNDS" };
        }

        // Release any existing highest bidder's deposit since the auction ends now.
        const previousBid = await tx.bid.findFirst({
            where: { auctionId },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            select: { id: true, bidderId: true, amount: true },
        });
        if (previousBid && previousBid.bidderId !== buyerId) {
            await creditInline(tx, {
                userId: previousBid.bidderId,
                amount: previousBid.amount.toString(),
                type: "RELEASE",
                description: "Deposit released after Buy Now",
                referenceId: previousBid.id,
            });
            await tx.walletTransaction.updateMany({
                where: { referenceId: previousBid.id, type: "HOLD", status: "HELD" },
                data: { status: "RELEASED" },
            });
        }

        // Charge the buyer's wallet.
        const debit = await debitInline(tx, {
            userId: buyerId,
            amount,
            type: "CHARGE",
            description: "Buy Now purchase",
            referenceId: auctionId,
        });
        if (debit.error === "INSUFFICIENT_FUNDS") return { error: "INSUFFICIENT_FUNDS" };

        const order = await createFulfilledOrder(tx, {
            auctionId,
            buyerId,
            sellerId: auction.product.sellerId,
            amount,
        });

        await tx.auction.update({
            where: { id: auctionId },
            data: { status: "ENDED", winnerId: buyerId },
        });
        await tx.auctionStatusHistory.create({
            data: { auctionId, fromStatus: "ACTIVE", toStatus: "ENDED", reason: "Sold via Buy Now" },
        });

        await notify(tx, {
            userId: buyerId,
            type: "ORDER_CREATED",
            title: "Order confirmed",
            content: `Your Buy Now order for "${auction.product.name}" is confirmed.`,
            data: { auctionId, orderId: order.id },
        });
        await notify(tx, {
            userId: auction.product.sellerId,
            type: "AUCTION_SOLD",
            title: "Your item sold",
            content: `"${auction.product.name}" was purchased via Buy Now.`,
            data: { auctionId, orderId: order.id },
        });

        return { order };
    });
