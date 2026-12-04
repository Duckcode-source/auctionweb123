/**
 * Quản lý phòng theo phiên và phòng riêng của tài khoản trên Socket.IO.
 */
import { Server } from "socket.io";
import { z } from "zod";
import { authenticate } from "../services/auth.service.js";
import { allowedOrigins } from "../config/cors.js";

export function attachRealtime(server) {
  const io = new Server(server, {
    cors: { origin: allowedOrigins },
    allowRequest: (req, done) =>
      done(null, !req.headers.origin || allowedOrigins.includes(req.headers.origin)),
    maxHttpBufferSize: 4096,
  });
  globalThis.auctionIO = io;
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const user = await authenticate({ headers: { authorization: `Bearer ${token}` } });
        socket.data.userId = user.id;
      }
      next();
    } catch {
      next(new Error("Phiên đăng nhập đã hết hạn."));
    }
  });
  io.on("connection", (socket) => {
    if (socket.data.userId) socket.join(`user:${socket.data.userId}`);
    const subscriptions = new Set();
    socket.on("auction:join", (id, ack) => {
      if (!z.string().uuid().safeParse(id).success) return;
      if (!subscriptions.has(id) && subscriptions.size >= 20) return;
      subscriptions.add(id);
      socket.join(`auction:${id}`);
      if (typeof ack === "function") ack({ serverTime: new Date().toISOString() });
    });
    socket.on("auction:leave", (id) => {
      if (typeof id === "string") {
        socket.leave(`auction:${id}`);
        subscriptions.delete(id);
      }
    });
  });
  return io;
}
