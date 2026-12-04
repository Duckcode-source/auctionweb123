/**
 * Kết hợp Socket.IO với đọc snapshot có thứ tự; tự đồng bộ khi mất mạng/kết nối lại.
 */
import { productApi } from "../api.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { API_URL } from "../../../shared/api/client.js";
import { getSession } from "../../../shared/auth/session.js";

export function useAuction(id, userId) {
  const [auction, setAuction] = useState(null),
    [error, setError] = useState(""),
    [connection, setConnection] = useState("connecting"),
    [now, setNow] = useState(() => Date.now());
  const offset = useRef(0),
    refreshRef = useRef(async () => {});
  const refresh = useCallback(() => refreshRef.current(), []);
  useEffect(() => {
    const state = {
      active: true,
      inFlight: null,
      queued: false,
      timer: null,
      latest: null,
    };
    /**
     * Đọc dữ liệu cần thiết cho màn hình, cập nhật trạng thái thành công hoặc thông báo lỗi.
     */
    async function load() {
      if (state.inFlight) {
        state.queued = true;
        await state.inFlight;
        return state.latest;
      }
      state.inFlight = (async () => {
        do {
          state.queued = false;
          try {
            const snapshot = await productApi.detail(id);
            if (!state.active) return;
            state.latest = snapshot;
            offset.current = Date.parse(snapshot.serverTime) - Date.now();
            setNow(Date.now() + offset.current);
            setAuction(snapshot);
            setError("");
          } catch (e) {
            if (state.active) setError(e.message);
          }
        } while (state.queued && state.active);
      })();
      try {
        await state.inFlight;
        return state.latest;
      } finally {
        state.inFlight = null;
      }
    }
    refreshRef.current = load;
    function schedule() {
      clearTimeout(state.timer);
      state.timer = setTimeout(load, 60);
    }
    const socket = io(API_URL, {
      auth: { token: getSession()?.token },
      reconnection: true,
      autoConnect: navigator.onLine,
    });
    socket.on("connect", () => {
      if (state.active) setConnection("live");
      socket.emit("auction:join", id);
      load();
    });
    socket.on("disconnect", () => state.active && setConnection("offline"));
    socket.on("connect_error", () => state.active && setConnection("offline"));
    socket.on("auction:updated", schedule);
    load();
    const poll = setInterval(load, 5000),
      clock = setInterval(() => state.active && setNow(Date.now() + offset.current), 250);
    function visibility() {
      if (document.visibilityState === "visible") load();
    }
    function offline() {
      socket.disconnect();
      setConnection("offline");
    }
    function online() {
      socket.connect();
      load();
    }
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      state.active = false;
      clearTimeout(state.timer);
      clearInterval(poll);
      clearInterval(clock);
      socket.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      refreshRef.current = async () => {};
    };
  }, [id, userId]);
  return { auction, error, connection, now, refresh };
}
