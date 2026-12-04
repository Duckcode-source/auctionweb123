/**
 * Hiển thị ô nhập dùng riêng trong form đăng sản phẩm; nhận dữ liệu và callback từ module sở hữu.
 */
export default function ListingField({
  field: key,
  label,
  form,
  change,
  type = "text",
  required = false,
  maxLength = 300,
  ...rest
}) {
  return (
    <label>
      {label}
      <input
        type={type}
        required={required}
        maxLength={maxLength}
        value={form[key]}
        onChange={(e) => change(key, e.target.value)}
        {...rest}
      />
    </label>
  );
}
