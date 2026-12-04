/**
 * Hiển thị quyết định duyệt/từ chối cùng lý do; nhận dữ liệu và callback từ module sở hữu.
 */
import { useState } from "react";
import { Modal } from "../../../components/ui/index.js";

export default function ReviewModal({ item, busy, onClose, onSubmit }) {
  const [status, setStatus] = useState("APPROVED"),
    [reason, setReason] = useState("");
  return (
    <Modal title="Xét duyệt phiên đấu giá" busy={busy} onClose={onClose}>
      <form
        className="found-form"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(status, reason);
        }}
      >
        <h3>{item.name}</h3>
        <label>
          Kết quả
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="APPROVED">Duyệt đăng công khai</option>
            <option value="REJECTED">Từ chối</option>
          </select>
        </label>
        <label>
          Ghi chú / lý do
          <textarea
            required
            minLength={1}
            maxLength={2000}
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <button className="found-button" disabled={busy}>
          {busy ? "Đang xử lý…" : "Lưu kết quả duyệt"}
        </button>
      </form>
    </Modal>
  );
}
