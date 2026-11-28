import express from "express";

import { getPaymentById } from "../controllers/payment.controller.js";

const router = express.Router();

router.get("/:paymentId", getPaymentById);

export default router;
