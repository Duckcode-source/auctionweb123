/**
 * Quản lý dữ liệu và vòng đời kết nối của tính năng, tách khỏi phần hiển thị.
 */
import { useEffect, useReducer } from "react";
import { actions, reducer } from "../duck.js";
import { getFeaturedAuction } from "../api.js";

export default function useHome() {
  const [state, dispatch] = useReducer(reducer, { featured: null });
  useEffect(() => {
    const abort = new AbortController();
    getFeaturedAuction(abort.signal)
      .then((featured) => dispatch(actions.setField("featured", featured)))
      .catch(() => {});
    return () => abort.abort();
  }, []);
  return state.featured;
}
