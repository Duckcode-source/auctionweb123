/**
 * Quản lý form đăng nhập/đăng ký và ngăn gửi lặp khi đang xử lý.
 */
import { authenticate } from "../api.js";
import { useRef, useReducer, useCallback } from "react";
import { saveSession } from "../../../shared/auth/session.js";
import { useNotify } from "../../../features/notifications/notification-context.js";
import { actions, reducer } from "../duck.js";

export function useAuthDialog({ mode, onSuccess }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    fullName: "",
    email: "",
    password: "",
    busy: false,
    error: "",
  }));
  const { fullName, email, password, busy, error } = state;
  const setFullName = useCallback((payload) => dispatch(actions.setField("fullName", payload)), []);
  const setEmail = useCallback((payload) => dispatch(actions.setField("email", payload)), []);
  const setPassword = useCallback((payload) => dispatch(actions.setField("password", payload)), []);
  const setBusy = useCallback((payload) => dispatch(actions.setField("busy", payload)), []);
  const setError = useCallback((payload) => dispatch(actions.setField("error", payload)), []);
  const signup = mode === "signup",
    notify = useNotify(),
    lock = useRef(false);

  /**
   * Kiểm dữ liệu form và gửi thao tác người dùng đã xác nhận.
   */
  async function submit(event) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const session = await authenticate(signup, {
        email,
        password,
        ...(signup ? { fullName } : {}),
      });
      saveSession(session);
      onSuccess(session.user);
      notify({
        type: "success",
        title: signup ? "Tạo tài khoản thành công" : "Chào mừng bạn trở lại",
        message: signup
          ? "Bạn có thể khám phá và đăng sản phẩm. Tài khoản cần được admin xác minh trước khi tham gia đấu giá."
          : `Xin chào ${session.user.fullName}.`,
      });
    } catch (e) {
      setError(e.message);
      notify({
        type: "error",
        title: signup ? "Chưa thể tạo tài khoản" : "Đăng nhập chưa thành công",
        message: e.message,
      });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return {
    signup,
    fullName,
    setFullName,
    email,
    setEmail,
    password,
    setPassword,
    busy,
    error,
    submit,
  };
}
