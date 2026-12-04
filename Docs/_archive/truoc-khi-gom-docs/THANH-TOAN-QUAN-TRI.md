# Thanh toán, đặt cọc và quản trị

Bản đồ án dùng Express MVC, PostgreSQL và Socket.IO. Tích hợp mới là **VNPAY Sandbox**, không xử lý tiền ngân hàng thật. Chưa cần triển khai hosting để tiếp tục phát triển. Khi chưa có tài khoản sandbox, nút VNPAY tự khóa; nạp demo vẫn dùng được nếu `ENABLE_DEMO_TOPUP=true`.

## 1. Các màn hình

- **Hồ sơ → Ví & đặt cọc**: số dư khả dụng, tiền đang giữ, nạp demo, nạp VNPAY, lịch sử yêu cầu online, chi tiết kết quả xác minh, các khoản cọc và sổ giao dịch.
- **Đơn hàng**: đơn thắng, hạn trả tiền, khấu trừ cọc và thanh toán phần còn lại; người bán xem đơn bán.
- **Duyệt & xác minh** (ADMIN): duyệt/từ chối sản phẩm và phiên, ghi lý do, xác minh người tham gia.
- **Kết quả đấu giá** (ADMIN): lọc theo ngày kết thúc phiên theo giờ Việt Nam, danh mục, trạng thái, tên sản phẩm/người bán; thống kê số phiên, người thắng, đơn đã trả/chờ trả/quá hạn, giá chốt và doanh số đã thanh toán. Theo dõi cọc đang giữ/đã hoàn/đã khấu trừ/mất do quá hạn. Xuất CSV theo bộ lọc, tối đa 5.000 phiên; API báo `X-Export-Truncated` nếu vượt giới hạn.
- **Giao dịch nạp ví** (ADMIN): 200 yêu cầu online mới nhất, tìm kiếm/lọc trạng thái trên danh sách này; đối chiếu số tiền, người nạp, mã yêu cầu, mã giao dịch VNPAY, ngân hàng, mã phản hồi và thời điểm cộng ví. Không có thao tác cộng tiền thủ công thay cho IPN.

## 2. Quy tắc tiền và cọc

| Sự kiện | Số dư khả dụng | Tiền giữ | Trạng thái cọc |
| --- | --- | --- | --- |
| Nạp demo / IPN thành công | + số tiền nạp | Không đổi | Không đổi |
| Tham gia phiên | − cọc | + cọc | HELD |
| Thua cuộc / hủy phiên hợp lệ | + cọc | − cọc | REFUNDED |
| Thắng và trả tiền | − phần còn lại | − cọc | APPLIED |
| Thắng nhưng quá hạn 24 giờ | Không đổi | − cọc | FORFEITED |

Thanh toán đơn chuyển toàn bộ giá bán vào ví người bán, chưa tính phí. Cọc không được vượt giá khởi điểm; khi thanh toán, máy chủ kiểm tra cọc còn HELD và không vượt tổng đơn. Khi mất cọc, số cọc chuyển vào ví người bán. Đây là quy tắc giả định của đồ án. Hoàn cọc là hoàn **về ví nội bộ**, chưa có rút tiền hoặc hoàn giao dịch về ngân hàng. Nạp demo và nạp sandbox đều là tiền thử nghiệm.

Các thao tác dùng transaction và khóa hàng, ghi sổ ví cùng giao dịch. Thứ tự bid lấy theo DB; WebSocket chỉ phát sau commit. Retry thanh toán không trừ tiền lần nữa. Người thua được hoàn ngay khi worker chốt phiên; người thắng tiếp tục giữ cọc đến khi thanh toán hoặc quá hạn.

## 3. Đăng ký và cấu hình VNPAY Sandbox

1. Đăng ký tài khoản thử nghiệm tại cổng VNPAY Sandbox, lấy `TmnCode` và `HashSecret` theo tài liệu chính thức. Chưa có tài khoản thì để trống, không dùng khóa giả để thanh toán trên cổng.
2. Điền trong `server/.env` trên máy, không commit hoặc gửi khóa qua chat:

```dotenv
VNPAY_TMN_CODE=
VNPAY_HASH_SECRET=
FRONTEND_URL=http://127.0.0.1:5173
VNPAY_RETURN_URL=http://localhost:5000/api/payments/vnpay/return
ENABLE_DEMO_TOPUP=true
```

3. Khởi động lại BE. API `GET /api/wallet/payment-methods` trả `vnpay.enabled=true` khi đã có hai khóa. Đây chỉ là kiểm tra có cấu hình, không phải xác nhận merchant đã được VNPAY kích hoạt.
4. Muốn thử trọn luồng với VNPAY, BE cần URL HTTPS công khai nhận IPN, có thể dùng tunnel khi phát triển. Đăng ký **IPN URL** với VNPAY: `https://<be-public>/api/payments/vnpay/ipn`. Đặt `VNPAY_RETURN_URL=https://<be-public>/api/payments/vnpay/return`. URL công khai/tunnel chưa được tạo tự động trong bản này.
5. `FRONTEND_URL` phải trùng origin FE đã đăng nhập (ví dụ dùng nhất quán `127.0.0.1`, không đổi sang `localhost`). Đăng nhập được lưu trong sessionStorage của tab; mở cổng trong cùng tab để quay lại giữ phiên. Khi triển khai, cập nhật FE `VITE_API_URL`, CORS và các URL tương ứng.
6. Vào ví, tạo yêu cầu 5.000–100.000.000 VND, mở VNPAY Sandbox, dùng thông tin thử nghiệm do VNPAY cung cấp. Sau khi quay về, xem trạng thái yêu cầu. Nếu còn chờ, kiểm tra IPN có đến BE không; không tự cộng ví từ kết quả trên trình duyệt.

Checkout luôn trỏ sandbox; chưa có chế độ production. Không đưa tích hợp này vào thanh toán thật khi ví vẫn cho nạp demo.

Tài liệu chính thức: [VNPAY FAQ — Return/IPN, đơn vị số tiền và mức tối thiểu](https://sandbox.vnpayment.vn/apis/docs/faqs/), [VNPAY Pay](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html), [HMAC SHA512](https://sandbox.vnpayment.vn/apis/docs/chuyen-doi-thuat-toan/changeTypeHash.html).

## 4. Luồng nạp tiền

```mermaid
sequenceDiagram
  actor U as Người dùng
  participant FE as React
  participant API as Express MVC
  participant DB as PostgreSQL
  participant VN as VNPAY Sandbox
  U->>FE: Nhập số tiền
  FE->>API: POST online, amount và requestKey
  API->>DB: Tạo yêu cầu PENDING, hạn 15 phút
  API-->>FE: URL đã ký HMAC SHA512
  FE->>VN: Mở checkout cùng tab
  VN->>API: GET IPN có chữ ký
  API->>API: Kiểm chữ ký, merchant, tiền, trạng thái
  API->>DB: Khóa yêu cầu, cộng ví và ghi sổ một lần
  API-->>VN: RspCode theo giao thức
  VN-->>API: Browser Return có chữ ký
  API-->>FE: Redirect về chi tiết yêu cầu
  FE->>API: Đọc trạng thái đã lưu
  API-->>FE: SUCCESS hoặc đang chờ IPN
```

Return và IPN có thể đến theo bất kỳ thứ tự nào. Return chỉ điều hướng, không thay đổi tiền. IPN xác minh HMAC SHA512 bằng so sánh thời gian hằng; kiểm merchant, số tiền VND × 100, mã thành công `00` cho cả response và transaction status. Không tin số tiền hoặc trạng thái do FE gửi.

- `request_key` duy nhất theo người dùng ngăn tạo trùng khi gửi lại. Cùng khóa nhưng đổi số tiền trả 409.
- Khóa `wallet_topups FOR UPDATE`, mã giao dịch cổng duy nhất và `wallet_transactions.topup_id` duy nhất bảo vệ cộng đúng một lần.
- Callback lặp của yêu cầu đã thành công trả `02`; sai chữ ký `97`, sai tiền `04`, không có yêu cầu `01`, lỗi xử lý `99`.
- Chỉ payload đã xác minh mới lưu vào `wallet_topup_events`, bỏ chữ ký. Sự kiện giống nhau không ghi lại. Callback sai chữ ký không tạo giao dịch.
- Yêu cầu chưa xác nhận hết hạn sau 15 phút. IPN thành công hợp lệ đến muộn vẫn cộng một lần; không bỏ mất khoản đã được cổng xác nhận.
- Hủy/thất bại không cộng tiền; callback thất bại đến sau SUCCESS không hạ trạng thái hoặc trừ ví.
- FE lấy trạng thái mỗi 5 giây và khi nhận sự kiện riêng của tài khoản; toast sử dụng portal nằm trên dialog.

## 5. Bảng bổ sung và quan hệ

```mermaid
erDiagram
  users ||--o{ wallet_topups : requests
  wallet_topups ||--o{ wallet_topup_events : verified_callbacks
  wallet_topups o|--o| wallet_transactions : credits_once
  users ||--o| wallets : owns
  wallets ||--o{ wallet_transactions : ledger
```

| Bảng / cột chính | Ý nghĩa |
| --- | --- |
| wallet_topups.id / user_id | UUID yêu cầu, người sở hữu; user FK |
| provider | Chỉ `VNPAY_SANDBOX`, CHECK ở DB |
| amount | numeric(18,0), CHECK từ 5.000 đến 100.000.000 VND |
| status | PENDING, SUCCESS, FAILED, CANCELLED, EXPIRED |
| request_key | Khóa retry; UNIQUE(user_id, request_key) |
| merchant_ref | Mã gửi cổng từ UUID bỏ dấu gạch; UNIQUE |
| provider_transaction_id | Mã VNPAY sau thành công; UNIQUE, nullable trước đó |
| checkout_url | URL checkout đã ký, chỉ trả chủ sở hữu |
| response_code / bank_code | Kết quả xác minh IPN gần nhất |
| paid_at / expires_at | Thời điểm cộng ví theo máy chủ / hạn checkout |
| created_at / updated_at | Dấu thời gian tạo/cập nhật |
| wallet_topup_events.id / topup_id | UUID sự kiện, FK yêu cầu |
| event_key | SHA256 nội dung canonical, UNIQUE(topup_id, event_key) |
| response_code / payload | Mã phản hồi, JSON tham số đã xác minh bỏ chữ ký |
| created_at | Thời điểm máy chủ ghi sự kiện |
| wallet_transactions.topup_id | FK nullable và UNIQUE; một yêu cầu online có tối đa một bút toán cộng ví |

Các index hỗ trợ lịch sử theo user/thời gian và quét trạng thái/hạn. Chi tiết toàn bộ 20 bảng, kiểu dữ liệu, giá trị mặc định, khóa ngoại, CHECK và index: [BAO-CAO-HE-THONG.md](../../../BE/auctionweb123/Docs/BAO-CAO-HE-THONG.md). Migration mới: `20261203020000_online_wallet_topups`.

## 6. API mới

Các endpoint dưới đây bắt đầu bằng `/api`; cần bearer token trừ hai callback public.

| Method / đường dẫn | Quyền | Nội dung |
| --- | --- | --- |
| GET /wallet/payment-methods | USER | Khả dụng demo/sandbox, giới hạn; không lộ khóa |
| POST /wallet/topups/online | USER | `{amount:"100000",requestKey:"UUID"}` → yêu cầu và checkout URL |
| GET /wallet/topups/online | USER | 100 yêu cầu mới nhất của chính mình |
| GET /wallet/topups/online/:id | Chủ sở hữu / ADMIN | Chi tiết, tự cập nhật hết hạn |
| GET /payments/vnpay/ipn | Public, chữ ký VNPAY | HTTP 200 JSON `{RspCode,Message}` theo giao thức |
| GET /payments/vnpay/return | Public, chữ ký VNPAY | HTTP 303 về ví; không cộng tiền |
| GET /admin/topups | ADMIN | 200 yêu cầu mới nhất toàn hệ thống |
| GET /admin/reports/auctions | ADMIN | Tổng hợp + danh sách phân trang, cùng snapshot DB |
| GET /admin/reports/auctions.csv | ADMIN | CSV UTF-8 BOM, chống công thức bảng tính |

Query báo cáo: `from`, `to` (YYYY-MM-DD, bao gồm cả ngày `to`, múi giờ Việt Nam); `categoryId`, `search`, `status` (ALL/ACTIVE/SCHEDULED/ENDED/CANCELLED/PENDING/REJECTED), `page`, `limit` (tối đa 100). Tổng giá chốt chỉ tính phiên đã kết thúc có người thắng; doanh số chỉ tính đơn PAID. Đây là số liệu dựa trên ngày kết thúc phiên, không phải ngày nạp hoặc ngày ngân hàng hạch toán.

## 7. Kiểm thử và giới hạn xác nhận

BE: `cd server` rồi `npm test`. Có kiểm tra transaction thực trên PostgreSQL local: retry checkout, quyền sở hữu, Return không cộng tiền, chữ ký giả/sai tiền/sai merchant, 20 IPN đồng thời chỉ một lần cộng ví, không dùng lại mã giao dịch cho yêu cầu khác, hủy, IPN thành công đến muộn, thiếu cấu hình; đồng thời kiểm luồng cọc, thanh toán, quyền admin, bộ lọc báo cáo và CSV. Khóa sandbox trong test là khóa giả chỉ ở process test, không ghi vào `.env` thực.

FE: trong `FE/auctionweb123/client`, chạy `npm run lint`, `npm run build`, `npm run test:e2e` khi BE local đang chạy. Chrome kiểm tra ví/thanh toán/hoàn cọc, duyệt/xác minh, lọc báo cáo, xuất CSV và giao diện VNPAY bị khóa khi thiếu khóa.

**Chưa xác nhận giao dịch end-to-end với máy chủ VNPAY thật** vì chưa có tài khoản sandbox và public IPN URL. Kiểm thử IPN hiện tại dùng callback ký mô phỏng để xác minh nghiệp vụ. Sau khi có merchant cần chạy bước 6 ở mục cấu hình, đối chiếu đủ yêu cầu SUCCESS, đúng số dư và một bút toán TOPUP trước khi demo.
