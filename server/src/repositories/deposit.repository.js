/**
 * Đọc/ghi PostgreSQL cho giữ cọc, ghi xác nhận quy chế và hoàn cọc khi hủy phiên; giữ kiểm tra phụ
 * thuộc dữ liệu ở tầng DB.
 */
import { one, transaction, notify } from "../config/database.js";
import { fail } from "../utils/domain-error.js";
import { lockAuction } from "./auction/locking.js";
import { ledger } from "./wallet/ledger.js";
import { publishAuction as publish } from "../realtime/events.js";
import { AUCTION_RULES, assertRulesAccepted } from "../domain/auction-rules.js";

/**
 * Khóa phiên, kiểm tra quy chế và giữ cọc đúng một lần; cho phép đăng ký trước giờ mở.
 */
export async function joinAuction(id, user, consent) {
  assertRulesAccepted(consent);
  if (!user.verified) fail(403, "Tài khoản cần được quản trị viên xác minh.");
  return transaction(async (db) => {
    const a = await lockAuction(db, id);
    const { available } = await one(db, "SELECT $1::timestamptz>clock_timestamp() AS available", [
      a.end_time,
    ]);
    if (!available || a.approval_status !== "APPROVED" || ["ENDED", "CANCELLED"].includes(a.status))
      fail(409, "Phiên đã kết thúc, bị hủy hoặc chưa được duyệt.");
    if (a.seller_id === user.id) fail(403, "Người bán không thể tham gia phiên của mình.");
    const old = await one(db, "SELECT * FROM deposits WHERE auction_id=$1 AND user_id=$2", [
      id,
      user.id,
    ]);
    if (old) return old;
    const wallet = await one(
      db,
      `UPDATE wallets SET balance=balance-$2,locked=locked+$2,updated_at=now() WHERE user_id=$1 AND balance>=$2 RETURNING *`,
      [user.id, a.deposit_amount],
    );
    if (!wallet) fail(409, "Số dư không đủ đặt cọc.");
    const deposit = await one(
      db,
      `WITH acceptance AS MATERIALIZED (SELECT clock_timestamp() AS at)
       INSERT INTO deposits(auction_id,user_id,amount,rules_version,rules_accepted_at)
       SELECT $1,$2,$3,$4,at FROM acceptance WHERE at<$5::timestamptz RETURNING *`,
      [id, user.id, a.deposit_amount, AUCTION_RULES.version, a.end_time],
    );
    if (!deposit) fail(409, "Phiên đã kết thúc trước khi ghi nhận đăng ký; tiền cọc chưa bị trừ.");
    await ledger(db, user.id, id, "DEPOSIT_HOLD", a.deposit_amount);
    await notify(
      db,
      user.id,
      "DEPOSIT",
      "Đặt cọc thành công",
      `Đã giữ ${a.deposit_amount} VND để tham gia phiên.`,
      { auctionId: id },
    );
    return deposit;
  });
}
/**
 * Hủy phiên chưa có bid, hoàn tiền cọc và ghi lý do trong cùng giao dịch.
 */
export async function cancelWithRefund(id, user, reason) {
  const result = await transaction(async (db) => {
    const a = await lockAuction(db, id);
    if (user.role !== "ADMIN" && a.seller_id !== user.id)
      fail(403, "Bạn không có quyền hủy phiên này.");
    if (["ENDED", "CANCELLED"].includes(a.status) || new Date(a.end_time) <= new Date())
      fail(409, "Phiên đã kết thúc hoặc đã hủy.");
    if (await one(db, "SELECT id FROM bids WHERE auction_id=$1 LIMIT 1", [id]))
      fail(409, "Phiên đã có lượt trả giá, không thể hủy.");
    const deposits = (
      await db.query(
        "SELECT * FROM deposits WHERE auction_id=$1 AND status='HELD' ORDER BY user_id",
        [id],
      )
    ).rows;
    for (const d of deposits) {
      await db.query(
        "UPDATE wallets SET balance=balance+$2,locked=locked-$2,updated_at=now() WHERE user_id=$1",
        [d.user_id, d.amount],
      );
      await db.query("UPDATE deposits SET status='REFUNDED',updated_at=now() WHERE id=$1", [d.id]);
      await ledger(db, d.user_id, id, "DEPOSIT_REFUND", d.amount);
      await notify(
        db,
        d.user_id,
        "AUCTION_CANCELLED",
        "Phiên đấu giá đã hủy",
        `Tiền cọc ${d.amount} VND đã được hoàn. Lý do: ${reason}`,
        { auctionId: id },
      );
    }
    await db.query(
      "INSERT INTO auction_status_histories(id,auction_id,from_status,to_status,reason) VALUES(gen_random_uuid(),$1,$2,'CANCELLED',$3)",
      [id, a.status, reason],
    );
    return one(
      db,
      "UPDATE auctions SET status='CANCELLED',updated_at=now() WHERE id=$1 RETURNING *",
      [id],
    );
  });
  publish(id);
  return result;
}
