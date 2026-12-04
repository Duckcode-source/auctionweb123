/**
 * Hiển thị lỗi kèm thao tác thử lại; nhận dữ liệu và callback từ module sở hữu.
 */
import { Symbol } from "./Symbol.jsx";

export function ErrorState({ message, onRetry }) {
  return (
    <div className="found-error" role="alert">
      <Symbol name="info" />
      <p>{message}</p>
      {onRetry && (
        <button className="found-button secondary" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}
