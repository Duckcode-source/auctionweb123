/**
 * Hiển thị phần tài khoản trong dashboard.
 */
import { Symbol } from "../../../components/ui/index.js";

export default function AccountTab({ user, busy, fullName, setFullName, saveProfile }) {
  return (
    <div className="found-panel">
      <h2>Thông tin tài khoản</h2>
      <form className="found-form" onSubmit={saveProfile}>
        <label>
          Họ và tên
          <input
            value={fullName}
            required
            minLength={2}
            maxLength={150}
            onChange={(e) => setFullName(e.target.value)}
          />
        </label>
        <label>
          Email
          <input value={user.email} readOnly type="email" />
        </label>
        <div className="found-notice">
          <Symbol name="shield" />
          <div>
            <strong>
              {user.verified ? "Tài khoản đã xác minh" : "Đang chờ xác minh thủ công"}
            </strong>
            <p>
              {user.verified
                ? "Bạn có thể nạp ví, giữ cọc và tham gia đấu giá."
                : "Vui lòng liên hệ quản trị viên để được kiểm tra thông tin. Trạng thái sẽ tự cập nhật khi được duyệt."}
            </p>
          </div>
        </div>
        <button className="found-button" disabled={busy}>
          {busy ? "Đang lưu…" : "Lưu thông tin"}
        </button>
      </form>
    </div>
  );
}
