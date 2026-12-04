/**
 * Hiển thị danh sách nạp online để đối chiếu; nhận dữ liệu và callback từ module sở hữu.
 */
import { money, dateTime } from "../../../shared/lib/format.js";
import { Badge, Empty, ErrorState, Loading, Modal } from "../../../components/ui/index.js";
import { useAdminTopups } from "../hooks/useAdminTopups.js";

export default function AdminTopups() {
  const { items, status, setStatus, search, setSearch, error, selected, setSelected, load, rows } =
    useAdminTopups();
  return (
    <section className="found-panel">
      <div className="found-section-heading">
        <div>
          <h2>Đối chiếu yêu cầu nạp ví</h2>
          <p className="found-muted">
            200 yêu cầu gần nhất. Chỉ IPN hợp lệ mới được cộng tiền; không có nút cộng tiền thủ
            công.
          </p>
        </div>
        <button className="found-link" onClick={load}>
          Cập nhật
        </button>
      </div>
      <div className="found-form-grid found-form">
        <label>
          Tìm giao dịch
          <input
            placeholder="Email, tên hoặc mã giao dịch"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label>
          Trạng thái nạp
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {["ALL", "PENDING", "SUCCESS", "FAILED", "CANCELLED", "EXPIRED"].map((value) => (
              <option key={value} value={value}>
                {value === "ALL" ? "Tất cả" : label(value)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <ErrorState message={error} onRetry={load} />}{" "}
      {!items ? (
        <Loading />
      ) : !rows.length ? (
        <Empty title="Chưa có giao dịch phù hợp" />
      ) : (
        <div className="found-table-wrap">
          <table className="found-table">
            <thead>
              <tr>
                <th>Người nạp</th>
                <th>Số tiền</th>
                <th>Trạng thái</th>
                <th>Mã VNPAY</th>
                <th>Cộng ví</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td>
                    <strong>{t.full_name}</strong>
                    <small className="found-block">{t.email}</small>
                  </td>
                  <td>{money(t.amount)}</td>
                  <td>
                    <Badge status={t.status}>{label(t.status)}</Badge>
                  </td>
                  <td>{t.provider_transaction_id || "Chưa có"}</td>
                  <td>{t.paid_at ? dateTime(t.paid_at) : "Chưa cộng"}</td>
                  <td>
                    <button className="found-link" onClick={() => setSelected(t)}>
                      Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selected && (
        <Modal title="Đối chiếu giao dịch" onClose={() => setSelected(null)}>
          <Badge status={selected.status}>{label(selected.status)}</Badge>
          <dl className="found-specs">
            {[
              ["Người nạp", selected.email],
              ["Số tiền", money(selected.amount)],
              ["Mã yêu cầu", selected.merchant_ref],
              ["Mã giao dịch", selected.provider_transaction_id || "Chưa xác nhận"],
              ["Ngân hàng", selected.bank_code || "Chưa xác nhận"],
              ["Mã phản hồi", selected.response_code || "Chưa nhận IPN"],
              ["Tạo lúc", dateTime(selected.created_at)],
              ["Cộng ví lúc", selected.paid_at ? dateTime(selected.paid_at) : "Chưa cộng"],
            ].map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="found-footnote">
            Môi trường VNPAY Sandbox. Khi có sai lệch, kiểm tra thông báo từ cổng và sổ ví trước khi
            xử lý.
          </p>
        </Modal>
      )}
    </section>
  );
}
const label = (status) =>
  ({
    PENDING: "Chờ xác nhận",
    SUCCESS: "Đã cộng ví",
    FAILED: "Không thành công",
    CANCELLED: "Đã hủy",
    EXPIRED: "Hết hạn",
  })[status] || status;
