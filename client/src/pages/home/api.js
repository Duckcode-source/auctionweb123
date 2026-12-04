/**
 * Tập hợp lời gọi API cho danh sách phiên và các bộ lọc; component và hook không phải lặp lại địa
 * chỉ HTTP.
 */
import { api } from "../../shared/api/client.js";

export async function getFeaturedAuction(signal) {
  return (
    (
      await api("auctions?status=ACTIVE&limit=1&sort=ending", undefined, {
        signal,
      })
    ).items[0] || null
  );
}
export const homeApi = {
  categories: () => api("categories"),
  watchlist: () => api("watchlist"),
  auctions: (params) => api("auctions?" + params),
};
