/**
 * Cấu hình ứng dụng Express: CORS, JSON, giới hạn yêu cầu, route và xử lý lỗi.
 */
import express from "express";
import cors from "cors";
import router from "./routes/express-router.js";
import { errorHandler } from "./middleware/error-handler.js";
import { requestLimits } from "./middleware/request-limits.js";
import { allowedOrigins } from "./config/cors.js";

const app = express();

app.disable("x-powered-by");
app.use((req, res, next) => {
  if (req.headers.origin && !allowedOrigins.includes(req.headers.origin))
    return res.status(403).json({ success: false, error: "Origin không được phép." });
  next();
});
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  }),
);
app.use(requestLimits());
app.use(express.json({ limit: "64kb" }));

app.use("/api", router);
app.get("/", (req, res) => res.json({ service: "Auction API", health: "/api/health" }));
app.use((req, res) => res.status(404).json({ success: false, error: "API không tồn tại." }));
app.use(errorHandler);

export default app;
