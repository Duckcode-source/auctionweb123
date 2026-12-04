/**
 * Hiển thị trạng thái chưa có dữ liệu; nhận dữ liệu và callback từ module sở hữu.
 */
import { Symbol } from "./Symbol.jsx";

export function Empty({ title = "Chưa có dữ liệu", children, action }) {
  return (
    <div className="found-empty">
      <Symbol name="image" size={30} />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
