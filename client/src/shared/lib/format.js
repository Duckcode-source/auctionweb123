/**
 * Định dạng tiền/ngày và tên trạng thái để các màn hình hiển thị thống nhất.
 */
export const money = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
export const dateTime = (value) =>
  value
    ? new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "Chưa có";
export function phaseOf(a, now = Date.now()) {
  if (a.status === "CANCELLED") return "CANCELLED";
  if (a.approval_status === "REJECTED") return "REJECTED";
  if (a.approval_status === "PENDING") return "PENDING";
  if (a.status === "ENDED" || Date.parse(a.end_time) <= now) return "ENDED";
  return Date.parse(a.start_time) > now ? "SCHEDULED" : "ACTIVE";
}
export const statusLabels = {
  ACTIVE: "Đang diễn ra",
  SCHEDULED: "Sắp bắt đầu",
  ENDED: "Đã kết thúc",
  CANCELLED: "Đã hủy",
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Bị từ chối",
  HELD: "Đang giữ cọc",
  REFUNDED: "Đã hoàn cọc",
  APPLIED: "Đã khấu trừ",
  FORFEITED: "Mất cọc",
  PENDING_PAYMENT: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  EXPIRED: "Quá hạn",
  TOPUP: "Nạp ví demo",
  DEPOSIT_HOLD: "Giữ tiền cọc",
  DEPOSIT_REFUND: "Hoàn tiền cọc",
  PAYMENT: "Thanh toán đơn",
  SALE: "Nhận tiền bán",
  FORFEIT: "Mất tiền cọc",
};
export function remaining(until, now = Date.now()) {
  const total = Math.max(0, Math.ceil((Date.parse(until) - now) / 1000));
  const days = Math.floor(total / 86400),
    hours = Math.floor((total % 86400) / 3600),
    minutes = Math.floor((total % 3600) / 60),
    seconds = total % 60;
  return `${days ? days + " ngày " : ""}${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
