/**
 * Hiển thị nhãn trạng thái dùng chung; nhận dữ liệu và callback từ module sở hữu.
 */
import { statusLabels } from "../../shared/lib/format.js";

export function Badge({ status, children }) {
  return (
    <span className={`found-badge found-badge-${String(status || "").toLowerCase()}`}>
      {children || statusLabels[status] || status}
    </span>
  );
}
