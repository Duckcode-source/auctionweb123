/**
 * Hiển thị quy chế đọc trước khi giữ cọc/trả giá; nhận dữ liệu và callback từ module sở hữu.
 */
import { money } from "../../../shared/lib/format.js";

export default function AuctionRules({ auction: a }) {
  return (
    <div>
      <p className="found-muted">
        Quy chế {a.rules?.version} · Trả giá lên thủ công · Kết thúc đúng giờ công bố
      </p>
      <ul className="found-rules">
        <li>
          Giá đầu tiên từ {money(a.starting_price)}; các giá hợp lệ bằng giá khởi điểm cộng một số
          nguyên lần bước {money(a.custom_increment)}. Bạn trả đúng giá đã xác nhận, hệ thống không
          trả tự động thay bạn.
        </li>
        <li>
          Có thể giữ cọc trước giờ mở phiên; chỉ được trả giá trong thời gian phiên diễn ra. Cọc{" "}
          {money(a.deposit_amount)} được giữ trong ví, hoàn về ví nếu không thắng.
        </li>
        <li>
          Người thắng trả phần còn lại trong {a.rules?.paymentWindowHours || 24} giờ, cọc được khấu
          trừ. Quá hạn mất cọc theo quy chế đồ án.
        </li>
        <li>
          Máy chủ dùng thời gian và thứ tự ghi nhận tại cơ sở dữ liệu. Hai người gửi cùng giá: chỉ
          lượt hợp lệ được nhận trước được chấp nhận. Không nhận giá sau giờ đóng và không gia hạn
          tự động.
        </li>
        <li>
          Không được tự đấu giá sản phẩm của mình. Sau khi có người đặt cọc, cấu hình phiên được
          khóa; khi đã có giá hợp lệ, không hủy phiên hoặc rút giá qua giao diện.
        </li>
      </ul>
    </div>
  );
}
