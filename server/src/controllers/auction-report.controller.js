/**
 * Nhận dữ liệu và trả HTTP cho báo cáo kết quả phiên, tổng tiền và xuất CSV; việc kiểm quyền được
 * thực hiện tại route.
 */
import { endpoint } from "../utils/endpoint.js";
import { getAuctionReport, reportCsv } from "../services/auction-report.service.js";

/**
 * GET /api/admin/reports/auctions: Lọc kết quả phiên và tổng hợp giá thắng, đơn trả tiền và tình
 * hình cọc.
 * Quyền: Chỉ quản trị viên.
 */
export const report = endpoint((req) => getAuctionReport(req.query));
/**
 * GET /api/admin/reports/auctions.csv: Tải báo cáo theo bộ lọc thành CSV UTF-8, tối đa 5.000
 * phiên.
 * Quyền: Chỉ quản trị viên.
 */
export const csv = async (req, res) => {
  const data = await getAuctionReport(req.query, { exportAll: true });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="auction-results.csv"');
  res.setHeader("X-Export-Truncated", String(data.truncated));
  return res.send(reportCsv(data.items));
};
