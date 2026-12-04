/**
 * Quản lý bộ lọc, tránh phản hồi cũ ghi đè báo cáo mới và tải CSV.
 */
import { dashboardApi } from "../api.js";
import { useCallback, useEffect, useRef, useReducer } from "react";
import { useNotify } from "../../../features/notifications/notification-context.js";
import { actions, reducer } from "../duck.js";

export function useAuctionResults() {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    data: null,
    error: "",
    categories: [],
    page: 1,
    busy: false,
    draft: {
      from: "",
      to: "",
      categoryId: "",
      status: "ALL",
      search: "",
    },
    filters: { from: "", to: "", categoryId: "", status: "ALL", search: "" },
  }));
  const { data, error, categories, page, busy, draft, filters } = state;
  const setData = useCallback((payload) => dispatch(actions.setField("data", payload)), []);
  const setError = useCallback((payload) => dispatch(actions.setField("error", payload)), []);
  const setCategories = useCallback(
    (payload) => dispatch(actions.setField("categories", payload)),
    [],
  );
  const setPage = useCallback((payload) => dispatch(actions.setField("page", payload)), []);
  const setBusy = useCallback((payload) => dispatch(actions.setField("busy", payload)), []);
  const setDraft = useCallback((payload) => dispatch(actions.setField("draft", payload)), []);
  const setFilters = useCallback((payload) => dispatch(actions.setField("filters", payload)), []);
  const notify = useNotify();

  const params = new URLSearchParams(
    Object.fromEntries(Object.entries({ ...filters, page, limit: 12 }).filter(([, v]) => v !== "")),
  ).toString();
  const activeRequest = useRef(null);
  const load = useCallback(async () => {
    activeRequest.current?.abort();
    const abort = new AbortController();
    activeRequest.current = abort;
    try {
      const result = await dashboardApi.report(params, abort.signal);
      if (abort.signal.aborted) return;
      setData(result);
      setError("");
    } catch (e) {
      if (!abort.signal.aborted) setError(e.message);
    }
  }, [params, setData, setError]);
  useEffect(() => {
    const abort = new AbortController();
    dashboardApi
      .categories(abort.signal)
      .then(setCategories)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => abort.abort();
  }, [setError, setCategories]);
  useEffect(() => {
    queueMicrotask(load);
    const timer = setInterval(load, 15000);
    return () => {
      clearInterval(timer);
      activeRequest.current?.abort();
    };
  }, [load]);
  async function download() {
    setBusy(true);
    try {
      const url = URL.createObjectURL(await dashboardApi.reportCsv(params)),
        link = document.createElement("a");
      link.href = url;
      link.download = "ket-qua-dau-gia.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify({
        type: "success",
        message: "Đã xuất báo cáo theo bộ lọc hiện tại (tối đa 5.000 phiên).",
      });
    } catch (e) {
      notify({ type: "error", message: e.message });
    } finally {
      setBusy(false);
    }
  }
  const change = (field, value) => setDraft((current) => ({ ...current, [field]: value }));

  return {
    data,
    error,
    categories,
    page,
    setPage,
    busy,
    draft,
    setDraft,
    setFilters,
    load,
    download,
    change,
  };
}
