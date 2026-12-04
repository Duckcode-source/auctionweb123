/**
 * Định nghĩa API cho chứng từ thanh toán đơn; các route đang mở được tập hợp trong
 * routes/index.js.
 */
import express from "express";
import { getPaymentById } from "../controllers/payment.controller.js";

const router = express.Router();

router.get("/:paymentId", getPaymentById);

export default router;
