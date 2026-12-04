# Tích hợp frontend và đấu giá thời gian thực

Frontend: `D:\Source\do-an\FE\auctionweb123`, nhánh `main`. Backend: `D:\Source\do-an\BE\auctionweb123`, nhánh `feature/backend-setup`. Các thay đổi đang lưu local, chưa commit/push.

## Chức năng đã nối API

| Màn hình | Dữ liệu và thao tác |
| --- | --- |
| Khám phá | Danh mục DB, tìm kiếm, lọc phiên đang diễn ra/sắp bắt đầu/đã kết thúc, sắp xếp, phân trang, cập nhật các thẻ đang xem qua socket |
| Chi tiết sản phẩm | Bộ ảnh, mô tả, câu chuyện, chất liệu/kích thước/xuất xứ/phụ kiện, giao nhận, thông tin người bán, sản phẩm liên quan |
| Phòng đấu giá | Đồng hồ theo giờ server, trạng thái kết nối, cọc, giá hiện tại, mức tối thiểu, xác nhận giữ cọc/trả giá, trạng thái dẫn đầu và kết quả |
| Lịch sử sản phẩm | Lượt đã được chấp nhận theo thứ tự DB, mã người tham gia ẩn danh, giá và thời gian server; phân trang |
| Tài khoản | Đăng ký/đăng nhập/đăng xuất, cập nhật tên, trạng thái xác minh, thu hồi phiên hết hạn |
| Ví & cọc | Số dư khả dụng/đang giữ, nạp tiền demo, sổ giao dịch, trạng thái từng khoản cọc |
| Phiên cá nhân | Phiên đã tham gia, lịch sử trả giá của mình, sản phẩm đã lưu trên DB, phiên đã đăng và lý do duyệt/từ chối |
| Đăng bán | Form hai bước, nhiều URL ảnh, thông số chi tiết, giá/bước giá/cọc, ngày giờ bắt đầu/kết thúc, xem lại trước khi gửi duyệt |
| Đơn hàng | Đơn mua/bán, giá thắng/cọc/phần còn lại/hạn thanh toán, xác nhận thanh toán ví |
| Quản trị | Thống kê và biểu đồ doanh số 7 ngày theo giờ Việt Nam; xem chi tiết trước khi duyệt; lý do duyệt/từ chối; xác minh/thu hồi xác minh |
| Thông báo | Hộp thông báo lưu DB, số chưa đọc, phân trang, đọc từng thông báo/đọc tất cả, mở đúng phiên hoặc trang ví/tài khoản |

Giao diện mới dùng màu xanh đậm, nền sáng, kiểu chữ và bố cục thẻ của Found. Các màn hình nghiệp vụ mới dùng tiếng Việt; phần nội dung thương hiệu trang chủ vẫn sử dụng bộ ngôn ngữ sẵn có. Không có eKYC, ngân hàng hoặc vận chuyển tích hợp; ví là tiền demo.

## 1. Mô hình Client–Server và thiết kế API

```mermaid
flowchart LR
  A[Trình duyệt A] -->|REST /api| E[Express MVC :5000]
  B[Trình duyệt B] -->|REST /api| E
  E --> S[Service]
  S --> R[Repository / transaction]
  R --> P[(PostgreSQL)]
  R -->|Sau COMMIT| W[Socket.IO cùng HTTP server]
  W -->|auction:updated| A
  W -->|auction:updated| B
```

Trình duyệt không ghi trực tiếp DB và không quyết định kết quả đấu giá. GET đọc dữ liệu; POST tạo tài khoản/phiên, giữ cọc, trả giá, thanh toán; PATCH giữ các endpoint chỉnh sửa MVC có sẵn. Header `Authorization: Bearer <token>` xác thực thao tác riêng tư. CORS giới hạn origin FE được cấu hình. Lỗi 401 thu hồi session phía FE; 403 là thiếu quyền/xác minh/cọc; 409 là xung đột nghiệp vụ; 422 là dữ liệu không hợp lệ. FE cũng xử lý định dạng lỗi object của các controller gốc.

`src/api.js` là điểm gọi API chung: chuẩn hóa lỗi, timeout 15 giây, hỗ trợ hủy GET, không tự retry yêu cầu ghi. Token lưu ở sessionStorage theo từng tab; refresh trang vẫn lấy lại tài khoản bằng `/auth/me`.

Tiền truyền bằng chuỗi VND nguyên. Server tính bằng BigInt và lưu numeric(18,0). Giá trả chỉ được FE hiển thị thành công sau khi nhận HTTP 201 từ server; không cập nhật giá lạc quan theo số người dùng vừa nhập.

## 2. WebSocket cập nhật giá tức thời

Socket.IO tự host cùng Express, không cần thuê dịch vụ WebSocket riêng. Khi mở chi tiết, FE join phòng `auction:<UUID>`. Sau khi transaction bid commit, server phát `auction:updated` chứa auctionId và serverTime. FE nhận tín hiệu rồi GET snapshot chính thức gồm giá, số bid, lịch sử, cọc và kết quả.

Snapshot chi tiết được đọc trong một transaction REPEATABLE READ READ ONLY. Vì vậy giá, số lượt, lịch sử và kết quả không lấy từ các thời điểm khác nhau trong lúc nhiều bid đang commit.

Client gộp tín hiệu socket gần nhau trong 60 ms, không gửi các request snapshot chồng chéo. Nếu đang tải, chỉ xếp một lần tải tiếp theo. Điều này tránh response cũ ghi đè giá mới và giảm tải khi nhiều người trả giá liên tiếp. Danh sách sản phẩm chỉ join các phòng đang hiển thị, tối đa 12 phòng/trang.

Các thông báo riêng dùng phòng `user:<UUID>` sau khi handshake được xác thực bằng token. Sự kiện `notifications:changed` chỉ là tín hiệu tải hộp thông báo; dữ liệu và quyền sở hữu vẫn được kiểm tra bằng API.

## 3. Khi nhiều người cùng bấm trả giá

```mermaid
sequenceDiagram
  actor A as Người mua A
  actor B as Người mua B
  participant API as Express
  participant DB as PostgreSQL
  participant WS as Socket.IO
  A->>API: POST bid amount=110000, requestKey=A
  B->>API: POST bid amount=110000, requestKey=B
  API->>DB: A: BEGIN + SELECT auction FOR UPDATE
  API->>DB: B: chờ khóa cùng phiên
  API->>DB: A: kiểm tra giờ DB, xác minh, cọc, bước giá
  API->>DB: A: INSERT bid + UPDATE price, winner
  DB-->>API: A: COMMIT
  API-->>A: 201 accepted
  API->>WS: auction:updated
  DB-->>API: B: lấy khóa và đọc giá mới
  API->>DB: B: mức giá không còn đạt tối thiểu, ROLLBACK
  API-->>B: 409 + mức tối thiểu mới
  WS-->>A: tải lại snapshot
  WS-->>B: tải lại snapshot
```

Quyết định nhận bid dựa trên khóa hàng của phiên, không dựa trên đồng hồ thiết bị hoặc thứ tự người dùng tự khai báo đã bấm. Không thể bảo đảm ai bấm chuột sớm hơn giữa hai thiết bị khác nhau; hệ thống công bố thứ tự được DB chấp nhận. Dùng `clock_timestamp()` sau khi lấy khóa để không nhận bid đã trễ trong thời gian chờ.

Bid đầu từ giá khởi điểm; bid sau ít nhất giá hiện tại + bước giá. Mọi mức phải đúng lưới `starting_price + k * increment`. Người tham gia phải được xác minh, có cọc HELD và không phải chủ sản phẩm. Khi B nhận 409, popup vẫn mở, hiển thị lỗi và cập nhật mức tối thiểu; B phải tự xác nhận mức mới. Hệ thống không tự tăng giá thay B.

Mỗi lần gửi dùng UUID requestKey. Trong lúc chờ, nút bị khóa và một ref ngăn double click trước khi React kịp render. Nếu mất mạng mà chưa biết server đã nhận hay chưa, gửi lại cùng mức giá sẽ giữ requestKey để server trả lại bid cũ thay vì ghi trùng. Thay đổi mức giá sẽ tạo yêu cầu mới. Nạp ví demo cũng dùng khóa retry; thanh toán đơn được server bảo vệ bằng khóa đơn và trạng thái PAID.

## 4. Ngắt mạng, reconnect và đếm ngược

- Lắng nghe `offline` để đổi trạng thái ngay, ngắt socket và giữ dữ liệu đang xem. Khi `online`, kết nối lại và tải snapshot.
- Khi socket connect/reconnect, join lại phòng và tải snapshot; không chờ một bid mới xuất hiện mới đồng bộ.
- GET dự phòng mỗi 5 giây trong phòng, mỗi 10 giây ở danh sách. Khi quay lại tab đang ẩn, phòng tải dữ liệu mới.
- Đồng hồ dùng chênh lệch giữa serverTime và giờ client; server vẫn quyết định thời điểm đóng. Client không gửi bid sau khi đồng hồ phiên đóng.
- WebSocket không phải nhật ký bền vững. Nếu mất event trong lúc ngắt mạng hoặc server restart, snapshot từ DB khôi phục trạng thái.

## 5. Thông báo và popup

Modal và toast đều dùng React portal vào document.body. Modal có z-index 1000, toast có z-index 2147483000 và không phụ thuộc stacking context của trang. Các toast phân loại success/error/info, có hàng đợi tối đa 4 thông báo, nút đóng, tạm dừng khi hover/focus và role status/alert cho trình đọc màn hình. Toast lỗi tồn tại lâu hơn toast thành công.

Modal có focus trap, Escape/đóng ngoài khi không bận, khóa cuộn nền và trả focus về nút mở. Khi đang gửi yêu cầu tài chính, modal và nút xác nhận không thể bị đóng/gửi trùng cho tới khi có phản hồi.

## 6. Chạy và kiểm thử

1. BE: tại `BE/auctionweb123/server`, chạy `npm.cmd ci`, `npm.cmd run db:migrate:deploy`, `npm.cmd run db:seed`, `npm.cmd run dev`.
2. FE: tại `FE/auctionweb123/client`, chạy `npm.cmd ci`, `npm.cmd run dev`. VITE_API_URL mặc định http://localhost:5000.
3. FE build: `npm.cmd run build`; lint: `npm.cmd run lint`.
4. E2E: `npm.cmd run test:e2e`. Dùng Chrome có sẵn trên Windows; có thể chỉ định PLAYWRIGHT_CHROME. Cần DB local đã seed và BE đang chạy. Admin lấy từ E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD hoặc SEED_PASSWORD trong `.env` BE. Chỉ chạy các URL/DB localhost. Fixture dùng user/auction riêng, dọn sau kiểm thử.
5. BE: `npm.cmd run check`, `npm.cmd test`.

Kết quả đã kiểm tra: 15 test BE; 6 test Chrome E2E. E2E kiểm tra toast bằng cả z-index và elementFromPoint khi dialog còn mở; hai browser đồng thời nhận đúng một HTTP 201 và một 409 cho cùng giá; bắt được frame auction:updated; ngắt mạng rồi nhận giá mới khi reconnect; UI ví/cọc/thanh toán; form tạo sản phẩm → admin duyệt/xác minh; desktop và viewport 390px. Screenshot nằm tại `FE/auctionweb123/client/test-results/` (được gitignore).

Đây là kiểm thử chức năng và tranh chấp cục bộ, chưa là benchmark công suất production. Cấu hình hiện tại hướng đến một Node process; nhiều instance cần pub/sub/Socket.IO adapter để phát sự kiện giữa các instance. Database row lock vẫn là nguồn bảo vệ tính đúng của bid.

Kiểm thử Chrome cũng cố ý bỏ phản hồi HTTP sau khi DB đã nhận bid. Người dùng kiểm tra lại từ popup với cùng requestKey; số bid vẫn giữ nguyên, không ghi thêm lượt trùng. Đây là tình huống khác với việc gửi lại một mức giá mới.


## Refactor 04/12/2026

Page có api.js/duck.js/hooks/components riêng. Component toàn cục chỉ còn primitive tại components/ui; thông báo là feature xuyên trang. Xem [REFACTOR-DUCK-MVC.md](./REFACTOR-DUCK-MVC.md).

Join cần {acceptRules:true,rulesVersion:detail.rules.version}; UI bắt buộc tick đồng ý. Cho giữ cọc trước giờ mở phiên APPROVED; bid vẫn bị chặn trước start_time và từ end_time. Sau khi có cọc, không sửa cấu hình phiên. Kết quả công khai dùng detail.result hoặc GET /api/auctions/:id/result, không lộ email người thắng. Xem [đối chiếu nghiệp vụ](./DOI-CHIEU-NGHIEP-VU-DAU-GIA.md).
