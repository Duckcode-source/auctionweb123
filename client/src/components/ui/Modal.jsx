/**
 * Hiển thị hộp thoại có portal và quản lý focus; nhận dữ liệu và callback từ module sở hữu.
 */
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { Symbol } from "./Symbol.jsx";

let modalCount = 0,
  previousOverflow = "";
/**
 * Đưa hộp thoại lên portal, giữ focus và cuộn trang đúng khi mở/đóng nhiều lớp.
 */
export function Modal({ title, children, onClose, busy = false, wide = false }) {
  const ref = useRef(null),
    titleId = useId(),
    closeRef = useRef(onClose),
    busyRef = useRef(busy);
  useEffect(() => {
    closeRef.current = onClose;
    busyRef.current = busy;
  }, [onClose, busy]);
  useEffect(() => {
    const previous = document.activeElement;
    if (modalCount++ === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    ref.current
      ?.querySelector("input:not(:disabled),button:not(:disabled),select,textarea")
      ?.focus();
    function keydown(event) {
      if (event.key === "Escape" && !busyRef.current) {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key !== "Tab") return;
      const nodes = [
        ...ref.current.querySelectorAll(
          'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
        ),
      ];
      const first = nodes[0],
        last = nodes.at(-1);
      if (!first) {
        event.preventDefault();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      if (--modalCount === 0) document.body.style.overflow = previousOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return createPortal(
    <div
      className="found-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        className={`found-modal ${wide ? "found-modal-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={ref}
        tabIndex={-1}
      >
        <div className="found-modal-heading">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="found-icon-button"
            onClick={onClose}
            disabled={busy}
            aria-label="Đóng hộp thoại"
          >
            <Symbol name="close" />
          </button>
        </div>
        {children}
      </section>
    </div>,
    document.body,
  );
}
