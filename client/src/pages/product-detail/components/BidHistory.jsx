/**
 * Hiển thị lịch sử trả giá công khai; nhận dữ liệu và callback từ module sở hữu.
 */
import { money, dateTime } from "../../../shared/lib/format.js";
import { Empty, ErrorState, Loading, Pagination } from "../../../components/ui/index.js";

export default function BidHistory({ a, history, historyPage, setHistoryPage, phase }) {
  return (
    <section className="found-history found-panel" aria-labelledby="history-title">
      <div className="found-section-heading">
        <div>
          <div className="eyebrow">DIỄN BIẾN PHIÊN ĐẤU GIÁ</div>
          <h2 id="history-title">
            Lịch sử trả giá<span className="title-period">.</span>
          </h2>
        </div>
        <span className="found-muted">{a.bid_count} lượt được chấp nhận</span>
      </div>
      {history?.error ? (
        <ErrorState message={history.error} onRetry={() => setHistoryPage(1)} />
      ) : !history ? (
        <Loading />
      ) : history.items.length === 0 ? (
        <Empty title="Chưa có lượt trả giá">
          Hãy là người đầu tiên tìm một ngôi nhà mới cho sản phẩm này.
        </Empty>
      ) : (
        <>
          <div className="found-table-wrap">
            <table className="found-table">
              <thead>
                <tr>
                  <th>Thứ tự</th>
                  <th>Người tham gia</th>
                  <th>Giá đặt</th>
                  <th>Thời gian máy chủ</th>
                </tr>
              </thead>
              <tbody>
                {history.items.map((b, index) => (
                  <tr key={b.id}>
                    <td>{history.pagination.total - (historyPage - 1) * 10 - index}</td>
                    <td>
                      {b.bidder_label}
                      {historyPage === 1 && index === 0 && (
                        <span className="found-top-bid">
                          {phase === "ENDED" ? "Giá thắng" : "Cao nhất"}
                        </span>
                      )}
                    </td>
                    <td>
                      <strong>{money(b.amount)}</strong>
                    </td>
                    <td>{dateTime(b.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={historyPage}
            totalPages={history.pagination.totalPages}
            onChange={setHistoryPage}
          />
        </>
      )}
      <p className="found-footnote">
        Chỉ hiển thị các lượt đã được máy chủ chấp nhận. Danh tính được thay bằng mã người tham gia;
        lượt trả giá trùng hoặc đến sau khi đóng phiên không được ghi vào lịch sử.
      </p>
    </section>
  );
}
