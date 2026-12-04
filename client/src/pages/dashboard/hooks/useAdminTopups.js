/**
 * Đọc danh sách yêu cầu nạp để quản trị viên lọc và đối chiếu.
 */
import { dashboardApi } from "../api.js";
import { useCallback, useEffect, useReducer } from "react";
import { actions, reducer } from "../duck.js";

export function useAdminTopups() {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    items: null,
    status: "ALL",
    search: "",
    error: "",
    selected: null,
  }));
  const { items, status, search, error, selected } = state;
  const setItems = useCallback((payload) => dispatch(actions.setField("items", payload)), []);
  const setStatus = useCallback((payload) => dispatch(actions.setField("status", payload)), []);
  const setSearch = useCallback((payload) => dispatch(actions.setField("search", payload)), []);
  const setError = useCallback((payload) => dispatch(actions.setField("error", payload)), []);
  const setSelected = useCallback((payload) => dispatch(actions.setField("selected", payload)), []);

  const load = useCallback(async () => {
    try {
      setItems(await dashboardApi.adminTopups());
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, [setItems, setError]);
  useEffect(() => {
    queueMicrotask(load);
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [load]);
  const rows = items?.filter(
    (t) =>
      (status === "ALL" || t.status === status) &&
      `${t.email} ${t.full_name} ${t.merchant_ref} ${t.provider_transaction_id || ""}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );

  return {
    items,
    status,
    setStatus,
    search,
    setSearch,
    error,
    selected,
    setSelected,
    load,
    rows,
  };
}
