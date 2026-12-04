import {
    countWalletTransactions,
    creditBalance,
    findUserBalance,
    findWalletTransactions,
} from "../repositories/wallet.repository.js";

export const getWallet = async (userId) => {
    const user = await findUserBalance(userId);
    if (!user) return null;
    return { balance: user.balance.toString() };
};

export const depositFunds = async (userId, amount) => {
    const result = await creditBalance({
        userId,
        amount,
        type: "DEPOSIT",
        description: "Simulated top-up (VND)",
    });
    if (result.error) return result;
    return { balance: result.balance };
};

export const getTransactions = async (userId, { page, limit }) => {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
        findWalletTransactions({ userId, skip, take: limit }),
        countWalletTransactions(userId),
    ]);

    return {
        items: items.map((item) => ({
            ...item,
            amount: item.amount.toString(),
            balanceAfter: item.balanceAfter.toString(),
        })),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};
