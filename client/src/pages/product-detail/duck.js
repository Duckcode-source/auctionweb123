/**
 * Gom action, reducer và selector của tính năng; hook dùng module này để quản lý trạng thái.
 */
import { createDuck } from "../../shared/state/create-duck.js";

const base = createDuck("product-detail");
export const types = {
  BID_ACCEPTED: "product-detail/bidAccepted",
  BID_EDITED: "product-detail/bidEdited",
};
export const actions = {
  ...base.actions,
  bidAccepted: () => ({ type: types.BID_ACCEPTED }),
  bidEdited: (amount) => ({ type: types.BID_EDITED, payload: amount }),
};
export function reducer(state, action) {
  switch (action.type) {
    case types.BID_ACCEPTED:
      return { ...state, dialog: null, retryPending: false, inlineError: "" };
    case types.BID_EDITED:
      return {
        ...state,
        amount: action.payload,
        retryPending: false,
        inlineError: "",
      };
    default:
      return base.reducer(state, action);
  }
}
export const selectors = {
  ...base.selectors,
  canRetry: (state) => state.retryPending && !state.busy,
};
