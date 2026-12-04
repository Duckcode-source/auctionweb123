import prisma from "../config/prisma.js";

const userSelection = {
    id: true,
    email: true,
    fullName: true,
    phone: true,
    avatarUrl: true,
    role: true,
    status: true,
    balance: true,
    createdAt: true,
};

const buildUserWhere = (search) => ({
    ...(search
        ? {
              OR: [
                  { email: { contains: search, mode: "insensitive" } },
                  { fullName: { contains: search, mode: "insensitive" } },
              ],
          }
        : {}),
});

export const findUsers = ({ skip, take, search }) =>
    prisma.user.findMany({
        where: buildUserWhere(search),
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip,
        take,
        select: userSelection,
    });

export const countUsers = (search) =>
    prisma.user.count({ where: buildUserWhere(search) });

export const setUserStatus = (userId, status) =>
    prisma.user.update({
        where: { id: userId },
        data: { status },
        select: userSelection,
    });

export const getStats = async () => {
    const [totalUsers, totalAuctions, activeAuctions, totalOrders, revenue] = await Promise.all([
        prisma.user.count(),
        prisma.auction.count(),
        prisma.auction.count({ where: { status: "ACTIVE" } }),
        prisma.order.count(),
        prisma.order.aggregate({ _sum: { totalAmount: true } }),
    ]);

    return {
        totalUsers,
        totalAuctions,
        activeAuctions,
        totalOrders,
        totalRevenue: revenue._sum.totalAmount?.toString() ?? "0",
    };
};
