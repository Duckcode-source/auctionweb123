/**
 * Hiển thị phần phiên của tôi trong dashboard.
 */
import { Link } from "react-router-dom";
import AuctionList from "./AuctionList.jsx";

export default function SellingTab({ data, open }) {
  return (
    <div className="found-panel">
      <div className="found-section-heading">
        <h2>Sản phẩm & phiên của tôi</h2>
        <Link className="found-link" to="/create-auction">
          Đăng phiên mới
        </Link>
      </div>
      {<AuctionList items={data.own} cancellable open={open} />}
      <p className="found-footnote">
        Mở chi tiết để xem kết quả duyệt và lý do. Chỉ hủy được phiên chưa có lượt trả giá; các
        khoản cọc được hoàn tự động.
      </p>
    </div>
  );
}
