/**
 * Khóa hàng phiên trước khi sửa dữ liệu và kiểm tra khoảng giờ nhận bid.
 */
import { one } from "../../config/database.js";
import { fail } from "../../utils/domain-error.js";

export async function lockAuction(db, id) {
  const auction = await one(
    db,
    `SELECT a.*,p.seller_id FROM auctions a JOIN products p ON p.id=a.product_id WHERE a.id=$1 FOR UPDATE OF a`,
    [id],
  );
  if (!auction) fail(404, "Không tìm thấy phiên đấu giá.");
  return auction;
}
export async function ensureOpen(db, auction) {
  const { open } = await one(
    db,
    `SELECT $1::timestamptz<=clock_timestamp() AND $2::timestamptz>clock_timestamp() AS open`,
    [auction.start_time, auction.end_time],
  );
  if (
    !open ||
    auction.approval_status !== "APPROVED" ||
    ["ENDED", "CANCELLED"].includes(auction.status)
  )
    fail(409, "Phiên chưa bắt đầu hoặc đã kết thúc.");
}
