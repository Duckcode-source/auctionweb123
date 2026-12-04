import { Server } from "socket.io";

import prisma from "../config/prisma.js";
import { verifyAccessToken } from "../utils/jwt.js";

let io = null;

const parseOrigins = () =>
    (process.env.CLIENT_URL || "http://localhost:5173")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);

export const initSocket = (httpServer) => {
    io = new Server(httpServer, {
        cors: {
            origin: parseOrigins(),
            credentials: true,
        },
    });

    io.use(async (socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token) return next(new Error("UNAUTHORIZED"));

        try {
            const payload = verifyAccessToken(token);
            const user = await prisma.user.findUnique({
                where: { id: payload.sub },
                select: { id: true, fullName: true, role: true },
            });
            if (!user || user.status !== "ACTIVE") return next(new Error("UNAUTHORIZED"));
            socket.data.user = user;
            return next();
        } catch {
            return next(new Error("UNAUTHORIZED"));
        }
    });

    io.on("connection", (socket) => {
        const user = socket.data.user;
        socket.join(`user:${user.id}`);

        socket.on("auction:join", (auctionId) => {
            if (typeof auctionId === "string") socket.join(`auction:${auctionId}`);
        });

        socket.on("auction:leave", (auctionId) => {
            if (typeof auctionId === "string") socket.leave(`auction:${auctionId}`);
        });
    });

    return io;
};

export const getIO = () => io;

export const emitToAuction = (auctionId, event, payload) => {
    if (io) io.to(`auction:${auctionId}`).emit(event, payload);
};

export const emitToUser = (userId, event, payload) => {
    if (io) io.to(`user:${userId}`).emit(event, payload);
};
