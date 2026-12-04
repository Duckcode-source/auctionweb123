/**
 * Hiển thị ảnh có phương án thay thế khi không tải được; nhận dữ liệu và callback từ module sở
 * hữu.
 */
import { Symbol } from "./Symbol.jsx";

export function ProductImage({ src, alt = "", className = "" }) {
  return src ? (
    <img
      className={className}
      src={src}
      alt={alt}
      onError={(event) => {
        event.currentTarget.hidden = true;
        event.currentTarget.parentElement.classList.add("found-image-missing");
      }}
    />
  ) : (
    <span className="found-image-placeholder">
      <Symbol name="image" size={32} />
      <span>Chưa có ảnh</span>
    </span>
  );
}
