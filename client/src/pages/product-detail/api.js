/**
 * Tập hợp lời gọi API cho chi tiết, lịch sử và thao tác đấu giá; component và hook không phải lặp
 * lại địa chỉ HTTP.
 */
import { api } from "../../shared/api/client.js";

export const productApi = {
  detail: (id) => api("auctions/" + id),
  history: (id, page, signal) =>
    api("auctions/" + id + "/bids?page=" + page + "&limit=10", undefined, {
      signal,
    }),
  wallet: () => api("wallet"),
  join: (id, consent) => api("auctions/" + id + "/join", consent),
  bid: (id, input) => api("auctions/" + id + "/bids", input),
};
