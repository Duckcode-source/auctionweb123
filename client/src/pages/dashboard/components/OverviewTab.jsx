/**
 * Hiển thị phần tổng quan trong dashboard.
 */
import { Link } from "react-router-dom";
import { money } from "../../../shared/lib/format.js";
import { Symbol } from "../../../components/ui/index.js";
import AuctionList from "./AuctionList.jsx";

export default function OverviewTab({ user, setParams, data, open, pending }) {
  return (
    <>
      <div className="found-stat-grid">
        <div className="found-stat-card">
          <span>Số dư khả dụng</span>
          <strong>{money(data.wallet.balance)}</strong>
          <button className="found-link" onClick={() => setParams({ tab: "wallet" })}>
            Quản lý ví
          </button>
        </div>
        <div className="found-stat-card">
          <span>Đang giữ cọc</span>
          <strong>{money(data.wallet.locked)}</strong>
          <small>
            {data.deposits.filter((d) => d.status === "HELD").length} khoản cọc đang giữ
          </small>
        </div>
        <div className="found-stat-card">
          <span>Phiên đã tham gia</span>
          <strong>{data.participations.length}</strong>
          <small>{data.bids.length} lượt trả giá gần nhất</small>
        </div>
      </div>
      {!user.verified && (
        <div className="found-notice">
          <Symbol name="shield" />
          <div>
            <strong>Hoàn tất xác minh để bắt đầu</strong>
            <p>
              Quản trị viên cần xác minh tài khoản trước khi bạn đặt cọc. Bạn vẫn có thể khám phá và
              đăng sản phẩm.
            </p>
          </div>
        </div>
      )}
      {pending.length > 0 && (
        <div className="found-notice">
          <Symbol name="clock" />
          <div>
            <strong>Bạn có {pending.length} đơn cần thanh toán</strong>
            <p>Thanh toán trong 24 giờ để giữ kết quả thắng đấu giá.</p>
            <button className="found-link" onClick={() => setParams({ tab: "orders" })}>
              Xem đơn hàng
            </button>
          </div>
        </div>
      )}
      <div className="found-panel">
        <div className="found-section-heading">
          <h2>Phiên bạn đã tham gia</h2>
          <Link className="found-link" to="/#auctions">
            Khám phá thêm
          </Link>
        </div>
        {<AuctionList items={data.participations.slice(0, 4)} open={open} />}
      </div>
    </>
  );
}
