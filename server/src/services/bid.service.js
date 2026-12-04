/**
 * Điều phối nghiệp vụ lịch sử và trả giá theo API gốc; giao việc đọc/ghi DB cho repository.
 */
import {
  countBidsForAuction,
  findApprovedAuctionForBidHistory,
  findBidsForAuction,
  placeBidAtomically,
} from "../repositories/bid.repository.js";
import { bid } from "../repositories/realtime-bid.repository.js";

export const getApprovedAuctionBidHistory = async (auctionId, { page, limit }) => {
  const auction = await findApprovedAuctionForBidHistory(auctionId);
  if (!auction) return null;

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    findBidsForAuction({ auctionId, skip, take: limit }),
    countBidsForAuction(auctionId),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Gửi đúng mức giá người mua xác nhận; giữ mã yêu cầu khi mất phản hồi để kiểm tra lại không tạo
 * trùng.
 */
export const submitBid = (auctionId, bidderId, amount) =>
  placeBidAtomically({ auctionId, bidderId, amount });

export const submitVerifiedBid = (auctionId, user, amount, requestKey) =>
  bid(auctionId, user, amount, requestKey);
