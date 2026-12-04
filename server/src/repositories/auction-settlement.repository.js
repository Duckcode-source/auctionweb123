/**
 * Đọc/ghi PostgreSQL cho chốt người thắng, hoàn cọc người thua và tạo đơn khi hết giờ; giữ kiểm
 * tra phụ thuộc dữ liệu ở tầng DB.
 */
import { one, transaction, notify } from "../config/database.js";
import { lockAuction } from "./auction/locking.js";
import { ledger } from "./wallet/ledger.js";
import { publishAuction as publish } from "../realtime/events.js";

/**
 * Chốt phiên đã hết giờ: hoàn người thua, giữ cọc người thắng và tạo tối đa một đơn hàng.
 */
export async function settle(id) {
  const changed = await transaction(async (db) => {
    const a = await lockAuction(db, id);
    const { due } = await one(db, "SELECT $1::timestamptz<=clock_timestamp() AS due", [a.end_time]);
    if (!due || a.approval_status !== "APPROVED" || ["ENDED", "CANCELLED"].includes(a.status))
      return false;
    const deposits = (
      await db.query(
        "SELECT * FROM deposits WHERE auction_id=$1 AND status='HELD' ORDER BY user_id",
        [id],
      )
    ).rows;
    for (const d of deposits) {
      if (d.user_id === a.winner_id) continue;
      await db.query(
        "UPDATE wallets SET balance=balance+$2,locked=locked-$2,updated_at=now() WHERE user_id=$1",
        [d.user_id, d.amount],
      );
      await db.query("UPDATE deposits SET status='REFUNDED',updated_at=now() WHERE id=$1", [d.id]);
      await ledger(db, d.user_id, id, "DEPOSIT_REFUND", d.amount);
      await notify(
        db,
        d.user_id,
        "REFUND",
        "Đã hoàn tiền đặt cọc",
        `Phiên kết thúc. ${d.amount} VND đã được hoàn về số dư khả dụng.`,
        { auctionId: id },
      );
    }
    if (a.winner_id)
      await db.query(
        `INSERT INTO orders(id,auction_id,buyer_id,seller_id,total_amount,payment_deadline,updated_at) VALUES(gen_random_uuid(),$1,$2,$3,$4,now()+interval '24 hours',now()) ON CONFLICT(auction_id) DO NOTHING`,
        [id, a.winner_id, a.seller_id, a.current_price],
      );
    if (a.winner_id)
      await notify(
        db,
        a.winner_id,
        "WON",
        "Bạn đã thắng phiên đấu giá",
        `Giá thắng ${a.current_price} VND. Vui lòng thanh toán trong 24 giờ.`,
        { auctionId: id },
      );
    await notify(
      db,
      a.seller_id,
      "AUCTION_ENDED",
      "Phiên đấu giá đã kết thúc",
      a.winner_id
        ? `Giá thắng: ${a.current_price} VND. Đang chờ người mua thanh toán.`
        : "Phiên kết thúc không có lượt trả giá.",
      { auctionId: id },
    );
    await db.query("UPDATE auctions SET status='ENDED',updated_at=now() WHERE id=$1", [id]);
    await db.query(
      "INSERT INTO auction_status_histories(id,auction_id,from_status,to_status,reason) VALUES(gen_random_uuid(),$1,$2,'ENDED','Hết thời gian')",
      [id, a.status],
    );
    return true;
  });
  if (changed) publish(id);
}
