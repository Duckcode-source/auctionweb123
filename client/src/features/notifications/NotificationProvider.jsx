/**
 * Quản lý hàng đợi toast và render trên portal để thông báo không bị hộp thoại che.
 */
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Symbol } from "../../components/ui/index.js";
import { NotificationContext as Context } from "./notification-context.js";

function Toast({ item, onRemove }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => onRemove(item.id), item.type === "error" ? 9000 : 5000);
    return () => clearTimeout(timer);
  }, [item.id, item.type, onRemove, paused]);
  return (
    <div
      className={`found-toast found-toast-${item.type}`}
      role={item.type === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="found-toast-symbol">
        <Symbol name={item.type === "success" ? "check" : "info"} />
      </span>
      <div>
        <strong>{item.title}</strong>
        <p>{item.message}</p>
      </div>
      <button
        type="button"
        className="found-icon-button"
        aria-label="Đóng thông báo"
        onClick={() => onRemove(item.id)}
      >
        <Symbol name="close" size={16} />
      </button>
    </div>
  );
}

export function NotificationProvider({ children }) {
  const [items, setItems] = useState([]);
  const remove = useCallback(
    (id) => setItems((current) => current.filter((item) => item.id !== id)),
    [],
  );
  const notify = useCallback((value) => {
    const item = typeof value === "string" ? { message: value } : value;
    const type = item.type || "info";
    const title =
      item.title ||
      {
        error: "Thao tác chưa thành công",
        success: "Đã hoàn tất",
        info: "Thông báo",
      }[type];
    setItems((current) =>
      [
        ...current.filter((x) => x.message !== item.message),
        { ...item, type, title, id: crypto.randomUUID() },
      ].slice(-4),
    );
  }, []);
  return (
    <Context.Provider value={notify}>
      {children}
      {createPortal(
        <div
          className="found-toast-stack"
          data-testid="toast-layer"
          aria-label="Thông báo thao tác"
        >
          {items.map((item) => (
            <Toast key={item.id} item={item} onRemove={remove} />
          ))}
        </div>,
        document.body,
      )}
    </Context.Provider>
  );
}
