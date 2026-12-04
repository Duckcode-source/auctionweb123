/**
 * Đọc/ghi PostgreSQL cho tìm phiên đã hết giờ và xử lý đơn quá hạn; giữ kiểm tra phụ thuộc dữ liệu
 * ở tầng DB.
 */
import { pool, one, transaction, notify } from "../config/database.js";
import { ledger } from "./wallet/ledger.js";
import { settle } from "./auction-settlement.repository.js";

/**
 * Xử lý các phiên hết giờ và đơn quá hạn theo từng giao dịch, giữ tiền nhất quán khi worker chạy
 * lại.
 */
export async function tick() {
  const ended = await pool.query(
    "SELECT id FROM auctions WHERE approval_status='APPROVED' AND status IN ('SCHEDULED','ACTIVE') AND end_time<=now() LIMIT 100",
  );
  for (const a of ended.rows) await settle(a.id);
  const expired = await pool.query(
    "SELECT id FROM orders WHERE status='PENDING_PAYMENT' AND payment_deadline<=now() LIMIT 100",
  );
  for (const o of expired.rows)
    await transaction(async (db) => {
      const order = await one(db, "SELECT * FROM orders WHERE id=$1 FOR UPDATE", [o.id]);
      if (order.status !== "PENDING_PAYMENT") return;
      const d = await one(
        db,
        "UPDATE deposits SET status='FORFEITED',updated_at=now() WHERE auction_id=$1 AND user_id=$2 AND status='HELD' RETURNING *",
        [order.auction_id, order.buyer_id],
      );
      if (d) {
        await db.query(
          "SELECT user_id FROM wallets WHERE user_id=ANY($1::uuid[]) ORDER BY user_id FOR UPDATE",
          [[order.buyer_id, order.seller_id]],
        );
        await db.query("UPDATE wallets SET locked=locked-$2,updated_at=now() WHERE user_id=$1", [
          order.buyer_id,
          d.amount,
        ]);
        await db.query("UPDATE wallets SET balance=balance+$2,updated_at=now() WHERE user_id=$1", [
          order.seller_id,
          d.amount,
        ]);
        await ledger(db, order.buyer_id, order.auction_id, "FORFEIT", d.amount);
        await ledger(db, order.seller_id, order.auction_id, "SALE", d.amount);
      }
      await db.query("UPDATE orders SET status='EXPIRED',updated_at=now() WHERE id=$1", [o.id]);
      await notify(
        db,
        order.buyer_id,
        "ORDER_EXPIRED",
        "Đơn hàng đã quá hạn",
        "Tiền cọc được chuyển cho người bán theo quy tắc phiên.",
        { auctionId: order.auction_id, orderId: o.id },
      );
    });
}
