/**
 * Tập hợp lời gọi API cho đăng sản phẩm và phiên; component và hook không phải lặp lại địa chỉ
 * HTTP.
 */
import { api } from "../../shared/api/client.js";

export const listingApi = {
  categories: () => api("categories"),
  create: (input) => api("auctions", input),
};
