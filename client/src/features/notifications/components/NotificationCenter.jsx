/**
 * Hiển thị hộp thư thông báo riêng của người dùng; nhận dữ liệu và callback từ module sở hữu.
 */
import { createPortal } from "react-dom";
import { dateTime } from "../../../shared/lib/format.js";
import { Empty, ErrorState, Loading, Pagination, Symbol } from "../../../components/ui/index.js";
import { useNotificationCenter } from "../hooks/useNotificationCenter.js";

export default function NotificationCenter() {
  const { open, setOpen, data, page, setPage, error, busy, button, panel, refresh, read } =
    useNotificationCenter();
  return (
    <>
      <button
        type="button"
        ref={button}
        className={`icon-button found-notification-button ${open ? "is-active" : ""}`}
        aria-label={`Thông báo, ${data?.unread || 0} chưa đọc`}
        aria-expanded={open}
        aria-controls="notification-inbox"
        onClick={() => setOpen(!open)}
      >
        <Symbol name="bell" />
        {data?.unread > 0 && <span className="icon-count">{Math.min(99, data.unread)}</span>}
      </button>
      {open &&
        createPortal(
          <section
            ref={panel}
            id="notification-inbox"
            className="found-inbox"
            aria-label="Hộp thông báo"
          >
            <div className="found-inbox-heading">
              <div>
                <h2>Thông báo</h2>
                <small>{data?.unread || 0} thông báo chưa đọc</small>
              </div>
              <button
                className="found-link"
                disabled={busy || !data?.unread}
                onClick={() => read(null)}
              >
                Đọc tất cả
              </button>
            </div>
            {error ? (
              <ErrorState message={error} onRetry={refresh} />
            ) : !data ? (
              <Loading />
            ) : data.items.length === 0 ? (
              <Empty title="Chưa có thông báo">
                Các cập nhật về phiên và giao dịch sẽ xuất hiện ở đây.
              </Empty>
            ) : (
              <>
                <div className="found-inbox-items">
                  {data.items.map((item) => (
                    <button
                      key={item.id}
                      className={`found-inbox-item ${item.read_at ? "" : "is-unread"}`}
                      disabled={busy}
                      onClick={() => read(item)}
                    >
                      <span className="found-inbox-icon">
                        <Symbol
                          name={
                            ["TOPUP", "REFUND", "PAYMENT", "SALE"].includes(item.type)
                              ? "wallet"
                              : item.type === "VERIFICATION"
                                ? "shield"
                                : "bell"
                          }
                          size={18}
                        />
                      </span>
                      <span>
                        <strong>{item.title}</strong>
                        <span>{item.content}</span>
                        <time dateTime={item.created_at}>{dateTime(item.created_at)}</time>
                      </span>
                      {!item.read_at && <i aria-label="Chưa đọc" />}
                    </button>
                  ))}
                </div>
                <Pagination
                  page={page}
                  totalPages={data.pagination.totalPages}
                  onChange={setPage}
                />
              </>
            )}
          </section>,
          document.body,
        )}
    </>
  );
}
