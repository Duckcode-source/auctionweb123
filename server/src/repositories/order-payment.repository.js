/**
 * Đọc/ghi PostgreSQL cho thanh toán đơn bằng ví, khấu trừ cọc và chuyển tiền người bán; giữ kiểm
 * tra phụ thuộc dữ liệu ở tầng DB.
 */
import { one, transaction, notify } from "../config/database.js";
import { fail } from "../utils/domain-error.js";
import { ledger } from "./wallet/ledger.js";

/**
 * Khóa đơn và ví để dùng cọc cùng phần tiền còn lại; gọi lại đơn đã trả không trừ tiền lần nữa.
 */
export async function payOrder(id, user) {
  return transaction(async (db) => {
    const order = await one(db, "SELECT * FROM orders WHERE id=$1 AND buyer_id=$2 FOR UPDATE", [
      id,
      user.id,
    ]);
    if (!order) fail(404, "Không tìm thấy đơn hàng.");
    if (order.status === "PAID") return order;
    const { payable } = await one(db, "SELECT $1::timestamptz>clock_timestamp() AS payable", [
      order.payment_deadline,
    ]);
    if (order.status !== "PENDING_PAYMENT" || !payable) fail(409, "Đơn đã quá hạn thanh toán.");
    const d = await one(
      db,
      "SELECT * FROM deposits WHERE auction_id=$1 AND user_id=$2 AND status='HELD' FOR UPDATE",
      [order.auction_id, user.id],
    );
    if (!d || BigInt(d.amount) > BigInt(order.total_amount))
      fail(409, "Khoản cọc không hợp lệ. Vui lòng liên hệ quản trị viên.");
    const held = d ? BigInt(d.amount) : 0n;
    const remaining = BigInt(order.total_amount) - held;
    // Always acquire wallets in UUID order to avoid buyer/seller lock inversion.
    await db.query(
      "SELECT user_id FROM wallets WHERE user_id=ANY($1::uuid[]) ORDER BY user_id FOR UPDATE",
      [[user.id, order.seller_id]],
    );
    const w = await one(
      db,
      "UPDATE wallets SET balance=balance-$2,locked=locked-$3,updated_at=now() WHERE user_id=$1 AND balance>=$2 AND locked>=$3 RETURNING *",
      [user.id, remaining.toString(), held.toString()],
    );
    if (!w) fail(409, "Số dư không đủ thanh toán phần còn lại.");
    await db.query("UPDATE wallets SET balance=balance+$2,updated_at=now() WHERE user_id=$1", [
      order.seller_id,
      order.total_amount,
    ]);
    if (d)
      await db.query("UPDATE deposits SET status='APPLIED',updated_at=now() WHERE id=$1", [d.id]);
    await ledger(db, user.id, order.auction_id, "PAYMENT", order.total_amount);
    await ledger(db, order.seller_id, order.auction_id, "SALE", order.total_amount);
    await db.query(
      "INSERT INTO payments(id,order_id,payment_method,provider,amount,status,paid_at,updated_at) VALUES(gen_random_uuid(),$1,'WALLET','INTERNAL',$2,'SUCCESS',now(),now())",
      [id, order.total_amount],
    );
    await notify(
      db,
      user.id,
      "PAYMENT",
      "Thanh toán thành công",
      `Đã thanh toán ${order.total_amount} VND từ ví, bao gồm tiền cọc.`,
      { auctionId: order.auction_id, orderId: id },
    );
    await notify(
      db,
      order.seller_id,
      "SALE",
      "Đã nhận thanh toán",
      `Ví được cộng ${order.total_amount} VND từ đơn đấu giá.`,
      { auctionId: order.auction_id, orderId: id },
    );
    return one(db, "UPDATE orders SET status='PAID',updated_at=now() WHERE id=$1 RETURNING *", [
      id,
    ]);
  });
}
