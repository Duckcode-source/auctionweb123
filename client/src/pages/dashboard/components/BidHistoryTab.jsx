/**
 * Hiển thị phần lịch sử trả giá trong dashboard.
 */
import { Link } from "react-router-dom";
import { money, dateTime } from "../../../shared/lib/format.js";
import { Empty } from "../../../components/ui/index.js";

export default function BidHistoryTab({ data }) {
  return (
    <div className="found-panel">
      <h2>Lịch sử trả giá của tôi</h2>
      {data.bids.length ? (
        <div className="found-table-wrap">
          <table className="found-table">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Giá bạn đặt</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {data.bids.map((b) => (
                <tr key={b.id}>
                  <td>
                    <Link to={`/product/${b.auction_id}`}>{b.name}</Link>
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
      ) : (
        <Empty title="Chưa có lượt trả giá" />
      )}
    </div>
  );
}
