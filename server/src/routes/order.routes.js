import express from "express";

import { getOrderById, getOrders } from "../controllers/order.controller.js";

const router = express.Router();

router.get("/", getOrders);
router.get("/:orderId", getOrderById);

export default router;
