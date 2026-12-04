/**
 * Hiển thị đồng ý quy chế và xác nhận giữ cọc; nhận dữ liệu và callback từ module sở hữu.
 */
import AuctionRules from "./AuctionRules.jsx";
import { Link } from "react-router-dom";
import { money } from "../../../shared/lib/format.js";
import { Modal } from "../../../components/ui/index.js";

export default function DepositDialog({
  acceptRules,
  setAcceptRules,
  user,
  a,
  setDialog,
  busy,
  inlineError,
  wallet,
  join,
}) {
  return (
    <Modal title="Đặt cọc tham gia phiên" busy={busy} onClose={() => setDialog(null)}>
      <p className="found-muted">{a.name}</p>
      <dl className="found-specs">
        <div>
          <dt>Số dư khả dụng</dt>
          <dd>{money(wallet?.balance)}</dd>
        </div>
        <div>
          <dt>Tiền cọc cần giữ</dt>
          <dd>{money(a.deposit_amount)}</dd>
        </div>
      </dl>
      <p>
        Tiền cọc được giữ trong ví cho phiên này. Nếu không thắng, bạn được hoàn cọc khi phiên kết
        thúc. Nếu thắng, cọc được trừ vào số tiền thanh toán.
      </p>
      {!user.verified && (
        <p className="found-field-error">
          Tài khoản cần được quản trị viên xác minh trước khi tham gia.
        </p>
      )}
      {Number(wallet?.balance) < Number(a.deposit_amount) && (
        <p className="found-field-error">Số dư chưa đủ. Hãy nạp thêm tiền vào ví.</p>
      )}
      {inlineError && (
        <p className="found-field-error" role="alert">
          {inlineError}
        </p>
      )}
      <AuctionRules auction={a} />
      <label className="found-consent">
        <input
          type="checkbox"
          checked={acceptRules}
          onChange={(e) => setAcceptRules(e.target.checked)}
          disabled={busy}
        />
        Tôi đã đọc và đồng ý quy chế phiên đấu giá
      </label>
      <div className="found-actions">
        <Link className="found-button secondary" to="/profile?tab=wallet">
          Đến ví
        </Link>
        <button
          className="found-button"
          disabled={
            busy ||
            !acceptRules ||
            !user.verified ||
            Number(wallet?.balance) < Number(a.deposit_amount)
          }
          onClick={join}
        >
          {busy ? "Đang giữ cọc…" : "Xác nhận đặt cọc"}
        </button>
      </div>
    </Modal>
  );
}
