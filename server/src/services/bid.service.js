import {
    countBidsForAuction,
    findApprovedAuctionForBidHistory,
    findBidsForAuction,
    placeBidAtomically,
} from "../repositories/bid.repository.js";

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

export const submitBid = (auctionId, bidderId, amount) =>
    placeBidAtomically({ auctionId, bidderId, amount });
