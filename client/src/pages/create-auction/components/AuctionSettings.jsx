/**
 * Hiển thị giá, cọc và thời gian của phiên; nhận dữ liệu và callback từ module sở hữu.
 */
import ListingField from "./ListingField.jsx";

export default function AuctionSettings({ form, change }) {
  return (
    <section className="found-panel">
      <h2>Thiết lập phiên đấu giá</h2>
      <div className="found-form-grid">
        {
          <ListingField
            field={"startingPrice"}
            label={"Giá khởi điểm (VND)"}
            form={form}
            change={change}
            {...{
              type: "number",
              required: true,
              min: 1,
              step: 1,
              max: "999999999999999",
            }}
          />
        }
        {
          <ListingField
            field={"customIncrement"}
            label={"Bước giá (VND)"}
            form={form}
            change={change}
            {...{
              type: "number",
              required: true,
              min: 1,
              step: 1,
              max: "999999999999999",
            }}
          />
        }
        {
          <ListingField
            field={"depositAmount"}
            label={"Tiền đặt cọc (VND)"}
            form={form}
            change={change}
            {...{
              type: "number",
              required: true,
              min: 0,
              step: 1,
              max: form.startingPrice,
            }}
          />
        }
      </div>
      <div className="found-form-grid">
        {
          <ListingField
            field={"startTime"}
            label={"Bắt đầu — bỏ trống để bắt đầu sau duyệt"}
            form={form}
            change={change}
            {...{ type: "datetime-local" }}
          />
        }
        {
          <ListingField
            field={"endTime"}
            label={"Kết thúc"}
            form={form}
            change={change}
            {...{
              type: "datetime-local",
              required: true,
            }}
          />
        }
      </div>
      <p className="found-footnote">
        Thời gian nhập theo múi giờ thiết bị, được chuyển sang UTC khi gửi máy chủ. Nếu hết hạn
        trước khi được duyệt, phiên sẽ không thể mở.
      </p>
    </section>
  );
}
