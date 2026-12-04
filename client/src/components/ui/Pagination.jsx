/**
 * Hiển thị điều khiển chuyển trang; nhận dữ liệu và callback từ module sở hữu.
 */
export function Pagination({ page, totalPages, onChange }) {
  return (
    totalPages > 1 && (
      <nav className="found-pagination" aria-label="Phân trang">
        <button
          className="found-button secondary"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Trang trước
        </button>
        <span>
          {page} / {totalPages}
        </span>
        <button
          className="found-button secondary"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Trang sau
        </button>
      </nav>
    )
  );
}
