/**
 * Hiển thị ảnh và cách giao nhận; nhận dữ liệu và callback từ module sở hữu.
 */
import { ProductImage } from "../../../components/ui/index.js";

export default function DeliveryFields({ form, change, imageUrls }) {
  return (
    <section className="found-panel">
      <h2>Ảnh & giao nhận</h2>
      <label>
        Ảnh sản phẩm — tối đa 8 URL, mỗi dòng một ảnh
        <textarea
          rows={3}
          maxLength={16000}
          value={form.images}
          placeholder="https://example.com/san-pham.jpg"
          onChange={(e) => change("images", e.target.value)}
        />
      </label>
      {imageUrls.length > 0 && (
        <div className="found-upload-previews">
          {imageUrls.slice(0, 8).map((src, i) => (
            <div key={src + i}>
              <ProductImage src={src} alt={`Ảnh ${i + 1}`} />
            </div>
          ))}
        </div>
      )}
      <label>
        Thông tin giao nhận
        <textarea
          maxLength={4000}
          rows={3}
          value={form.shippingInfo}
          placeholder="Địa điểm giao nhận, thời gian hoặc phí dự kiến"
          onChange={(e) => change("shippingInfo", e.target.value)}
        />
      </label>
    </section>
  );
}
