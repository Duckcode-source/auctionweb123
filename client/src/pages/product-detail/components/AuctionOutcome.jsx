/**
 * Hiển thị kết quả phiên đã chốt; nhận dữ liệu và callback từ module sở hữu.
 */
import { money, dateTime } from "../../../shared/lib/format.js";

export default function AuctionOutcome({ result }) {
  if (!result) return null;
  return (
    <section className="found-panel" aria-labelledby="auction-result-title">
      <h2 id="auction-result-title">Kết quả phiên đấu giá</h2>
      <dl className="found-specs">
        <div>
          <dt>Kết quả</dt>
          <dd>
            {result.outcome === "SOLD" ? "Đã xác định người thắng" : "Không có lượt trả giá hợp lệ"}
          </dd>
        </div>
        <div>
          <dt>Người thắng</dt>
          <dd>{result.winnerLabel || "Không có"}</dd>
        </div>
        <div>
          <dt>Giá thắng</dt>
          <dd>{result.winningAmount ? money(result.winningAmount) : "—"}</dd>
        </div>
        <div>
          <dt>Kết thúc</dt>
          <dd>{dateTime(result.endTime)}</dd>
        </div>
        <div>
          <dt>Tham gia / lượt trả giá</dt>
          <dd>
            {result.participantCount} / {result.bidCount}
          </dd>
        </div>
      </dl>
      <p className="found-footnote">
        Kết quả được máy chủ chốt theo lượt hợp lệ cao nhất. Danh tính công khai dùng mã người tham
        gia.
      </p>
    </section>
  );
}
