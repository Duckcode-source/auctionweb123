import prisma from "../config/prisma.js";

export const findUserBalance = (userId) =>
    prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, balance: true },
    });

export const findWalletTransactions = ({ userId, skip, take }) =>
    prisma.walletTransaction.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take,
    });

export const countWalletTransactions = (userId) =>
    prisma.walletTransaction.count({ where: { userId } });

// Atomically credit the user's balance and append an audit trail row.
export const creditBalance = ({ userId, amount, type, description, referenceId, status = "COMPLETED" }) =>
    prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`;

        const user = await tx.user.findUnique({
            where: { id: userId },
            select: { balance: true },
        });
        if (!user) return { error: "USER_NOT_FOUND" };

        const newBalance = (BigInt(user.balance.toString()) + BigInt(amount)).toString();

        await tx.user.update({
            where: { id: userId },
            data: { balance: newBalance },
        });

        const transaction = await tx.walletTransaction.create({
            data: {
                userId,
                type,
                amount,
                balanceAfter: newBalance,
                status,
                description: description ?? null,
                referenceId: referenceId ?? null,
            },
        });

        return { balance: newBalance, transaction };
    });
