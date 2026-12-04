/**
 * Tính trạng thái phiên từ kết quả duyệt, trạng thái lưu và thời gian hiện tại.
 */
export function auctionPhase(auction, now = Date.now()) {
  if (auction.status === "CANCELLED") return "CANCELLED";
  if (auction.approval_status === "PENDING") return "PENDING";
  if (auction.approval_status === "REJECTED") return "REJECTED";
  if (auction.status === "ENDED" || Date.parse(auction.end_time) <= now) return "ENDED";
  return Date.parse(auction.start_time) > now ? "SCHEDULED" : "ACTIVE";
}
