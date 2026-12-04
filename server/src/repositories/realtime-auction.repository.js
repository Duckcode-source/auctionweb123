/**
 * Đọc/ghi PostgreSQL cho chuyển tiếp import cũ tới các repository chuyên trách; giữ kiểm tra phụ
 * thuộc dữ liệu ở tầng DB.
 */
// Compatibility facade for scripts and older imports. Runtime services use focused repositories.
export { lockAuction, ensureOpen } from "./auction/locking.js";
export { publishAuction as publish } from "../realtime/events.js";
export { joinAuction, cancelWithRefund } from "./deposit.repository.js";
export { bid } from "./realtime-bid.repository.js";
export { settle } from "./auction-settlement.repository.js";
export { payOrder } from "./order-payment.repository.js";
export { tick } from "./auction-lifecycle.repository.js";
