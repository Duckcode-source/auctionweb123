/**
 * Hiển thị trạng thái đang tải; nhận dữ liệu và callback từ module sở hữu.
 */
export function Loading({ label = "Đang tải dữ liệu…" }) {
  return (
    <div className="found-loading" role="status">
      <span className="found-spinner" />
      {label}
    </div>
  );
}
