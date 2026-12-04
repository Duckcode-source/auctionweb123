/**
 * Gom action, reducer và selector của tính năng; hook dùng module này để quản lý trạng thái.
 */
import { createDuck } from "../../shared/state/create-duck.js";

const base = createDuck("dashboard");
export const actions = base.actions;
export const reducer = base.reducer;
export const selectors = {
  ...base.selectors,
  pendingOrders: (state, userId) =>
    state.data?.orders.filter((o) => o.buyer_id === userId && o.status === "PENDING_PAYMENT") || [],
};
