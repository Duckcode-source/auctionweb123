/**
 * Điều phối nghiệp vụ quản lý phiên theo giao diện API MVC gốc; giao việc đọc/ghi DB cho
 * repository.
 */
import {
  countApprovedAuctions,
  countPendingAuctionsForAdmin,
  cancelAuctionRecord,
  findApprovedAuctionById,
  findApprovedAuctions,
  findAuctionForAdmin,
  findAuctionForUpdate,
  findOpenAuctionForProduct,
  findPendingAuctionsForAdmin,
  findProductForAuction,
  insertAuction,
  moderateAuctionRecord,
  updateAuctionRecord,
} from "../repositories/auction.repository.js";

const toAuctionResponse = ({ product, _count, ...auction }) => {
  const { seller, ...productDetails } = product;
  return {
    ...auction,
    product: productDetails,
    seller,
    bidCount: _count.bids,
  };
};

export const getApprovedAuctions = async ({
  page,
  limit,
  status,
  categoryId,
  search,
  sortBy,
  order,
}) => {
  const skip = (page - 1) * limit;
  const filters = { status, categoryId, search };
  const [rows, total] = await Promise.all([
    findApprovedAuctions({ ...filters, skip, take: limit, sortBy, order }),
    countApprovedAuctions(filters),
  ]);

  return {
    items: rows.map(toAuctionResponse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getApprovedAuctionById = async (auctionId) => {
  const auction = await findApprovedAuctionById(auctionId);
  return auction ? toAuctionResponse(auction) : null;
};

export const createSellerAuction = async (sellerId, input) => {
  const product = await findProductForAuction(input.productId);
  if (!product || product.status !== "ACTIVE") return { error: "PRODUCT_NOT_FOUND" };
  if (product.sellerId !== sellerId) return { error: "FORBIDDEN" };

  const existingAuction = await findOpenAuctionForProduct(input.productId);
  if (existingAuction) return { error: "PRODUCT_HAS_OPEN_AUCTION" };

  try {
    const auction = await insertAuction(input);
    return { auction };
  } catch (error) {
    if (error.code === "P2002") return { error: "PRODUCT_HAS_OPEN_AUCTION" };
    throw error;
  }
};

/**
 * Kiểm chủ sở hữu và điều kiện sửa phiên; repository kiểm lại điều kiện khi đã giữ khóa DB.
 */
export const updateSellerAuction = async (auctionId, user, updates) => {
  const auction = await findAuctionForUpdate(auctionId);
  if (!auction) return { error: "AUCTION_NOT_FOUND" };

  if (user.role !== "ADMIN" && auction.product.sellerId !== user.id) {
    return { error: "FORBIDDEN" };
  }

  const hasStarted = auction.startTime <= new Date();
  if (
    auction.status !== "SCHEDULED" ||
    hasStarted ||
    auction._count.bids > 0 ||
    auction._count.deposits > 0
  ) {
    return { error: "AUCTION_LOCKED" };
  }

  const startTime = updates.startTime ?? auction.startTime;
  const endTime = updates.endTime ?? auction.endTime;
  if (endTime <= startTime) return { error: "INVALID_TIME_RANGE" };

  const data = { ...updates };
  if (auction.approvalStatus !== "PENDING") data.approvalStatus = "PENDING";

  const updatedAuction = await updateAuctionRecord(auctionId, data);
  if (updatedAuction.error) return updatedAuction;
  return { auction: updatedAuction };
};

export const cancelSellerAuction = async (auctionId, userId, role, reason) => {
  const auction = await findAuctionForUpdate(auctionId);
  if (!auction) return { error: "AUCTION_NOT_FOUND" };
  if (role !== "ADMIN" && auction.product.sellerId !== userId) return { error: "FORBIDDEN" };
  return cancelAuctionRecord(auctionId, reason);
};

export const getAdminPendingAuctions = async ({ page, limit }) => {
  const skip = (page - 1) * limit;
  const [rows, total] = await Promise.all([
    findPendingAuctionsForAdmin({ skip, take: limit }),
    countPendingAuctionsForAdmin(),
  ]);
  return {
    items: rows.map(toAuctionResponse),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

export const getAdminAuctionById = async (auctionId) => {
  const auction = await findAuctionForAdmin(auctionId);
  return auction ? toAuctionResponse(auction) : null;
};

export const reviewPendingAuction = async (auctionId, reviewerId, status, reason) => {
  const result = await moderateAuctionRecord(auctionId, reviewerId, status, reason);
  return result.error ? result : { auction: toAuctionResponse(result.auction) };
};
