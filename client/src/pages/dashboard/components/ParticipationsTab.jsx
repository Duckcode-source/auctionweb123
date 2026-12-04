/**
 * Hiển thị phần phiên tham gia trong dashboard.
 */
import AuctionList from "./AuctionList.jsx";

export default function ParticipationsTab({ data, open }) {
  return (
    <div className="found-panel">
      <h2>Các phiên đã tham gia</h2>
      {<AuctionList items={data.participations} open={open} />}
    </div>
  );
}
