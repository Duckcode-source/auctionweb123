import prisma from "../config/prisma.js";
import { settleAuctionWinner } from "../repositories/auction-close.repository.js";
import { emitToAuction, emitToUser } from "../socket/index.js";

const openDueAuctions = async () => {
    const due = await prisma.auction.findMany({
        where: {
            status: "SCHEDULED",
            approvalStatus: "APPROVED",
            startTime: { lte: new Date() },
        },
        select: { id: true },
    });

    for (const { id } of due) {
        const updated = await prisma.$transaction(async (tx) => {
            const changed = await tx.auction.updateMany({
                where: { id, status: "SCHEDULED", approvalStatus: "APPROVED", startTime: { lte: new Date() } },
                data: { status: "ACTIVE" },
            });
            if (changed.count !== 1) return null;
            await tx.auctionStatusHistory.create({
                data: { auctionId: id, fromStatus: "SCHEDULED", toStatus: "ACTIVE", reason: "Auction opened by scheduler" },
            });
            return id;
        });

        if (updated) {
            emitToAuction(id, "auction:opened", { auctionId: id });
        }
    }
};

const closeDueAuctions = async () => {
    const due = await prisma.auction.findMany({
        where: { status: "ACTIVE", endTime: { lte: new Date() } },
        select: { id: true },
    });

    for (const { id } of due) {
        const result = await settleAuctionWinner({ auctionId: id });
        if (!result.error) {
            emitToAuction(id, "auction:ended", result);
            if (result.winnerId) {
                emitToUser(result.winnerId, "auction:won", result);
            }
        }
    }
};

let interval = null;

export const startAuctionWorker = (intervalMs = 3000) => {
    if (interval) return interval;
    interval = setInterval(async () => {
        try {
            await openDueAuctions();
            await closeDueAuctions();
        } catch (error) {
            console.error("Auction worker error:", error);
        }
    }, intervalMs);
    return interval;
};

export const stopAuctionWorker = () => {
    if (interval) clearInterval(interval);
    interval = null;
};
