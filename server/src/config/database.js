/**
 * Quản lý pool PostgreSQL và giao dịch DB; thông báo realtime được phát sau COMMIT.
 */
import "dotenv/config";
import pg from "pg";

const { Pool } = pg;
export const pool = (globalThis.auctionPool ??= new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
}));
/**
 * Gộp thay đổi DB thành một giao dịch; chỉ phát thông báo tài khoản sau khi COMMIT thành công.
 */
export async function transaction(work) {
  const db = await pool.connect();
  db.notificationUsers = new Set();
  try {
    await db.query("BEGIN");
    const value = await work(db);
    await db.query("COMMIT");
    for (const id of db.notificationUsers)
      globalThis.auctionIO?.to(`user:${id}`).emit("notifications:changed");
    return value;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    delete db.notificationUsers;
    db.release();
  }
}
export async function notify(db, userId, type, title, content, data = {}) {
  await db.query(
    "INSERT INTO notifications(id,user_id,type,title,content,data) VALUES(gen_random_uuid(),$1,$2,$3,$4,$5)",
    [userId, type, title, content, JSON.stringify(data)],
  );
  db.notificationUsers?.add(userId);
}
export async function one(db, sql, args = []) {
  return (await db.query(sql, args)).rows[0];
}
export { fail } from "../utils/domain-error.js";
