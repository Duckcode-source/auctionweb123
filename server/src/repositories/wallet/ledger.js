/**
 * Ghi sổ thay đổi ví trong cùng giao dịch DB với thao tác làm đổi tiền.
 */
import { randomUUID } from "node:crypto";

export async function ledger(db, userId, auctionId, kind, amount, key = randomUUID()) {
  await db.query(
    `INSERT INTO wallet_transactions(user_id,auction_id,kind,amount,request_key) VALUES($1,$2,$3,$4,$5)`,
    [userId, auctionId, kind, amount, key],
  );
}
