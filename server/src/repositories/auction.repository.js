/**
 * Đọc/ghi PostgreSQL cho quản lý phiên theo giao diện API MVC gốc; giữ kiểm tra phụ thuộc dữ liệu
 * ở tầng DB.
 */
import prisma from "../config/prisma.js";

const buildWhere = ({ status, categoryId, search }) => ({
  approvalStatus: "APPROVED",
  ...(status ? { status } : {}),
  product: {
    is: {
      category: { isActive: true },
      ...(categoryId ? { categoryId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
  },
});

export const auctionSelection = {
  product: {
    select: {
      id: true,
      name: true,
      condition: true,
      description: true,
      category: {
        select: { id: true, name: true, slug: true },
      },
      seller: {
        select: { id: true, fullName: true, avatarUrl: true },
      },
      images: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, imageUrl: true, sortOrder: true },
      },
    },
  },
  _count: { select: { bids: true } },
};

export const findApprovedAuctions = ({ status, categoryId, search, skip, take, sortBy, order }) =>
  prisma.auction.findMany({
    where: buildWhere({ status, categoryId, search }),
    include: auctionSelection,
    orderBy: [{ [sortBy]: order }, { id: "asc" }],
    skip,
    take,
  });

export const countApprovedAuctions = (filters) =>
  prisma.auction.count({ where: buildWhere(filters) });

export const findApprovedAuctionById = (id) =>
  prisma.auction.findFirst({
    where: { id, ...buildWhere({}) },
    include: auctionSelection,
  });

export const findProductForAuction = (productId) =>
  prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, sellerId: true, status: true },
  });

export const findOpenAuctionForProduct = (productId) =>
  prisma.auction.findFirst({
    where: {
      productId,
      status: { in: ["SCHEDULED", "ACTIVE"] },
    },
    select: { id: true },
  });

export const insertAuction = ({ productId, startingPrice, customIncrement, startTime, endTime }) =>
  prisma.auction.create({
    data: {
      productId,
      startingPrice,
      currentPrice: startingPrice,
      customIncrement,
      startTime,
      endTime,
      status: "SCHEDULED",
      approvalStatus: "PENDING",
      statusHistories: {
        create: { fromStatus: null, toStatus: "SCHEDULED" },
      },
    },
  });

export const findAuctionForUpdate = (id) =>
  prisma.auction.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      approvalStatus: true,
      startTime: true,
      endTime: true,
      product: { select: { sellerId: true } },
      _count: { select: { bids: true, deposits: true } },
    },
  });

/**
 * Khóa phiên như luồng đăng ký; chặn sửa sau cọc/bid và buộc xét duyệt lại khi thay đổi.
 */
export const updateAuctionRecord = (id, data) =>
  prisma.$transaction(async (tx) => {
    // Same auction row lock as join/bid: registration and mutation cannot race.
    const [locked] =
      await tx.$queryRaw`SELECT id,start_time>clock_timestamp() AS future FROM auctions WHERE id=${id}::uuid FOR UPDATE`;
    if (!locked) return { error: "AUCTION_NOT_FOUND" };
    const current = await tx.auction.findUnique({
      where: { id },
      include: { _count: { select: { bids: true, deposits: true } } },
    });
    if (
      !locked.future ||
      current.status !== "SCHEDULED" ||
      current._count.bids ||
      current._count.deposits
    )
      return { error: "AUCTION_LOCKED" };
    if ((data.endTime ?? current.endTime) <= (data.startTime ?? current.startTime))
      return { error: "INVALID_TIME_RANGE" };
    return tx.auction.update({
      where: { id },
      data: { ...data, approvalStatus: "PENDING" },
    });
  });

export const cancelAuctionRecord = (id, reason) =>
  prisma.$transaction(async (tx) => {
    const current = await tx.auction.findUnique({
      where: { id },
      select: {
        status: true,
        startTime: true,
        _count: { select: { bids: true } },
      },
    });
    if (!current) return { error: "AUCTION_NOT_FOUND" };

    const now = new Date();
    if (current.status !== "SCHEDULED" || current.startTime <= now || current._count.bids > 0) {
      return { error: "AUCTION_NOT_CANCELLABLE" };
    }

    const changed = await tx.auction.updateMany({
      where: { id, status: "SCHEDULED", startTime: { gt: now } },
      data: { status: "CANCELLED" },
    });
    if (changed.count !== 1) return { error: "AUCTION_NOT_CANCELLABLE" };

    await tx.auctionStatusHistory.create({
      data: {
        auctionId: id,
        fromStatus: "SCHEDULED",
        toStatus: "CANCELLED",
        reason,
      },
    });

    const auction = await tx.auction.findUnique({ where: { id } });
    return { auction };
  });

const adminAuctionWhere = {
  approvalStatus: "PENDING",
  status: "SCHEDULED",
};

export const findPendingAuctionsForAdmin = ({ skip, take }) =>
  prisma.auction.findMany({
    where: adminAuctionWhere,
    include: auctionSelection,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    skip,
    take,
  });

export const countPendingAuctionsForAdmin = () =>
  prisma.auction.count({ where: adminAuctionWhere });

export const findAuctionForAdmin = (id) =>
  prisma.auction.findUnique({ where: { id }, include: auctionSelection });

export const moderateAuctionRecord = (id, reviewerId, status, reason) =>
  prisma.$transaction(async (tx) => {
    const current = await tx.auction.findUnique({
      where: { id },
      select: { approvalStatus: true, status: true },
    });
    if (!current) return { error: "AUCTION_NOT_FOUND" };
    if (current.approvalStatus !== "PENDING" || current.status !== "SCHEDULED") {
      return { error: "AUCTION_NOT_PENDING" };
    }

    const changed = await tx.auction.updateMany({
      where: { id, approvalStatus: "PENDING", status: "SCHEDULED" },
      data: { approvalStatus: status },
    });
    if (changed.count !== 1) return { error: "AUCTION_NOT_PENDING" };

    await tx.auctionModerationReview.create({
      data: {
        auctionId: id,
        reviewerId,
        status,
        reason,
        reviewedAt: new Date(),
      },
    });

    const auction = await tx.auction.findUnique({
      where: { id },
      include: auctionSelection,
    });
    return { auction };
  });
