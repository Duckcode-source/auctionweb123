/**
 * Hiển thị phần duyệt và xác minh trong dashboard.
 */
import { Link } from "react-router-dom";
import { money, dateTime } from "../../../shared/lib/format.js";
import { Badge, Empty } from "../../../components/ui/index.js";

export default function ModerationTab({ user, data, open }) {
  return (
    <>
      <div className="found-stat-grid">
        {[
          ["Tài khoản", data.stats?.users],
          ["Phiên đang diễn ra", data.stats?.live],
          ["Chờ duyệt", data.stats?.pending],
          ["Tổng lượt trả giá", data.stats?.bids],
        ].map(([label, value]) => (
          <div className="found-stat-card" key={label}>
            <span>{label}</span>
            <strong>{value || 0}</strong>
          </div>
        ))}
      </div>
      <div className="found-panel">
        <div className="found-section-heading">
          <h2>Doanh số đã thanh toán</h2>
          <strong>{money(data.stats?.sales)}</strong>
        </div>
        <div className="found-sales-chart" role="img" aria-label="Doanh số 7 ngày gần nhất">
          {data.stats?.daily.map((d) => (
            <div key={d.day}>
              <span>{money(d.amount)}</span>
              <div
                style={{
                  height: `${Math.max(3, (Number(d.amount) / Math.max(1, ...data.stats.daily.map((v) => Number(v.amount)))) * 100)}px`,
                }}
              />
              <small>{d.day}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="found-panel">
        <h2>Duyệt sản phẩm & phiên</h2>
        {data.adminAuctions.filter((a) => a.approval_status === "PENDING").length ? (
          data.adminAuctions
            .filter((a) => a.approval_status === "PENDING")
            .map((a) => (
              <div key={a.id} className="found-moderation-row">
                <div>
                  <Link to={`/product/${a.id}`}>
                    <h3>{a.name}</h3>
                  </Link>
                  <p>
                    {a.seller} · {money(a.starting_price)} · Cọc {money(a.deposit_amount)}
                  </p>
                  <small>Kết thúc {dateTime(a.end_time)}</small>
                </div>
                <div className="found-actions">
                  <Link className="found-button secondary" to={`/product/${a.id}`}>
                    Xem chi tiết
                  </Link>
                  <button className="found-button" onClick={() => open("review", a)}>
                    Xét duyệt
                  </button>
                </div>
              </div>
            ))
        ) : (
          <Empty title="Đã xử lý hết phiên chờ duyệt" />
        )}
      </div>
      <div className="found-panel">
        <h2>Xác minh người tham gia</h2>
        <div className="found-table-wrap">
          <table className="found-table">
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th>Vai trò</th>
                <th>Xác minh</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.full_name}</strong>
                    <small className="found-block">{u.email}</small>
                  </td>
                  <td>{u.role === "ADMIN" ? "Quản trị" : "Người dùng"}</td>
                  <td>
                    <Badge status={u.verified ? "APPROVED" : "PENDING"}>
                      {u.verified ? "Đã xác minh" : "Chờ xác minh"}
                    </Badge>
                  </td>
                  <td>
                    {u.id !== user.id && (
                      <button className="found-link" onClick={() => open("verify", u)}>
                        {u.verified ? "Thu hồi xác minh" : "Xác minh"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
