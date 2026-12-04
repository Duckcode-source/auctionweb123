/**
 * Hiển thị phần phiên đã lưu trong dashboard.
 */
import { Empty, Symbol } from "../../../components/ui/index.js";
import AuctionList from "./AuctionList.jsx";

export default function SavedTab({ onSave, data, refresh, open }) {
  return (
    <div className="found-panel">
      <h2>Những món đồ đã lưu</h2>
      {data.saved.length ? (
        data.saved.map((a) => (
          <div className="found-saved-row" key={a.id}>
            {<AuctionList items={[a]} open={open} />}
            <button
              className="found-icon-button"
              aria-label={`Bỏ lưu ${a.name}`}
              onClick={async () => {
                await onSave(a.id);
                refresh();
              }}
            >
              <Symbol name="heart" />
            </button>
          </div>
        ))
      ) : (
        <Empty title="Bộ sưu tập của bạn đang trống">
          Nhấn trái tim trên sản phẩm để lưu vào đây.
        </Empty>
      )}
    </div>
  );
}
