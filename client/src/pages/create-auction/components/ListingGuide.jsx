/**
 * Hiển thị hướng dẫn ngắn khi đăng bán; nhận dữ liệu và callback từ module sở hữu.
 */
import { Symbol } from "../../../components/ui/index.js";

export default function ListingGuide() {
  return (
    <aside className="found-create-guide">
      <Symbol name="shield" size={26} />
      <h2>Một phiên đấu giá rõ ràng.</h2>
      <p>Ảnh thật, mô tả đúng tình trạng và bước giá hợp lý giúp người mua yên tâm.</p>
      <ul>
        <li>Người mua được xác minh trước khi tham gia.</li>
        <li>Giữ cọc một lần cho mỗi phiên.</li>
        <li>Giá được xác nhận theo thứ tự xử lý tại máy chủ.</li>
        <li>Hoàn cọc người thua khi hết phiên.</li>
        <li>Người thắng thanh toán trong 24 giờ.</li>
      </ul>
      <p className="found-footnote">
        Hệ thống dùng ví demo cho đồ án. Không đăng thông tin nhạy cảm hoặc giấy tờ cá nhân trong mô
        tả công khai.
      </p>
    </aside>
  );
}
