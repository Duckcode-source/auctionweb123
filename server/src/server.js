/**
 * Khởi động HTTP, Socket.IO và worker; đóng kết nối có kiểm soát khi dừng máy chủ.
 */
import "dotenv/config";
import { createServer } from "node:http";
import app from "./app.js";
import { pool } from "./config/database.js";
import prisma from "./config/prisma.js";
import { attachRealtime } from "./realtime/socket.server.js";
import { startAuctionWorker } from "./workers/auction.worker.js";

const port = Number(process.env.PORT || 5000);
const server = createServer(app);
const io = attachRealtime(server);
await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(port, "0.0.0.0", resolve);
});
console.log(`Auction Express API listening on http://localhost:${port}`);
const stopWorker = startAuctionWorker();
let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  const timeout = setTimeout(() => process.exit(1), 10000);
  timeout.unref();
  await stopWorker();
  await new Promise((resolve) => io.close(resolve));
  await Promise.allSettled([pool.end(), prisma.$disconnect()]);
  clearTimeout(timeout);
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
