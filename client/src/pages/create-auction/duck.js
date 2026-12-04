/**
 * Gom action, reducer và selector của tính năng; hook dùng module này để quản lý trạng thái.
 */
import { createDuck } from "../../shared/state/create-duck.js";

export const { actions, reducer, selectors } = createDuck("create-auction");
