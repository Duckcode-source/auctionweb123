# Hệ thống sàn đấu giá trực tuyến theo thời gian thực

Tài liệu thiết kế và mô tả bản triển khai đồ án, ngày 03/12/2026. Phần từ điển dữ liệu cuối tài liệu được sinh từ DB sau migration bằng `node scripts/report.mjs` trong `server/`.

Chi tiết thanh toán sandbox, IPN, cấu hình merchant, quy tắc cọc và báo cáo quản trị: [THANH-TOAN-QUAN-TRI.md](./THANH-TOAN-QUAN-TRI.md). Chưa có merchant nên chưa chạy giao dịch trọn luồng với VNPAY; kiểm thử hiện dùng callback ký mô phỏng.

Cấu trúc source và đối chiếu nghiệp vụ cập nhật 04/12/2026: [REFACTOR-DUCK-MVC.md](./REFACTOR-DUCK-MVC.md), [DOI-CHIEU-NGHIEP-VU-DAU-GIA.md](./DOI-CHIEU-NGHIEP-VU-DAU-GIA.md).

## 1. Phạm vi và yêu cầu

| Nhóm | Nội dung đã triển khai |
| --- | --- |
| Tài khoản | Đăng ký, đăng nhập, đăng xuất, cập nhật tên; băm mật khẩu scrypt, token ngẫu nhiên lưu hash |
| Người mua | Xem phiên, xem lịch sử, được admin xác minh, nạp ví demo/VNPAY Sandbox, giữ cọc, trả giá, thanh toán đơn thắng |
| Người bán | Tạo sản phẩm/ảnh URL và phiên, cấu hình thời gian, bước giá, cọc; xem phiên đã đăng và đơn bán |
| Admin | Duyệt/từ chối sản phẩm và phiên, xác minh người tham gia, thống kê số người/phiên/bid/doanh số |
| Realtime | Socket.IO cùng process Node; phòng theo auction UUID; thông báo sau commit; FE tải snapshot khi kết nối lại và mỗi 5 giây |
| Kết thúc | Worker mỗi giây chốt người thắng, hoàn cọc người thua, tạo đơn; xử lý mất cọc đơn quá hạn |

Không có ngân hàng, eKYC, vận chuyển thực tế, tranh chấp hoặc phí sàn trong bản này. Tiền demo không phải tiền thật. Các bảng OAuth và payment event được giữ từ schema gốc để mở rộng, nạp online sử dụng wallet_topups và wallet_topup_events riêng qua VNPAY Sandbox. Thông báo, watchlist, ví/cọc, chi tiết/lịch sử sản phẩm, đơn hàng và quản trị đã được nối vào UI. Kiểm thử tải cục bộ chứng minh tính đúng, chưa phải số liệu năng lực của môi trường production.

## 2. Kiến trúc và lựa chọn công nghệ

```mermaid
flowchart LR
  B[Trình duyệt React / Vite :5173] -->|REST bearer token| N[Express.js MVC :5000]
  B <-->|Socket.IO / WebSocket| S[Custom Node HTTP server]
  S --> N
  N --> L[Auth / Auction / Wallet services]
  L -->|pg / SQL parameterized| P[(PostgreSQL 17 :55432)]
  W[Worker mỗi giây] --> L
  L -->|Sau COMMIT| S
```

Backend nằm ở `BE/auctionweb123`, nhánh `feature/backend-setup`. Frontend nằm ở `FE/auctionweb123`, nhánh `main`. Bản FE đã chỉnh là thay đổi local chưa commit/push. Thư mục `client` có sẵn trong BE là snapshot cũ, không phải UI đang tích hợp.

Source chính phát triển tiếp từ MVC có sẵn trong `server/src`: `routes` xác định endpoint/quyền; `controllers` đọc input và tạo response; `services` điều phối nghiệp vụ; `repositories` truy cập DB và bảo vệ transaction; `config` quản lý kết nối; `validators` kiểm tra dữ liệu; `middleware` xử lý lỗi và giới hạn request; `realtime` phát sự kiện; `workers` xử lý phiên đến hạn. Các controller/service/repository cũ vẫn được giữ và mở rộng. `src/app.js` cấu hình Express; `src/server.js` chạy HTTP + Socket.IO + worker. `lib` chỉ còn các export chuyển tiếp cho import cũ, không có bộ nghiệp vụ riêng.

Prisma tiếp tục phục vụ các repository quản lý sản phẩm, danh mục, hồ sơ, đơn và migration. Các transaction đấu giá/ví dùng `pg` trong repository để kiểm soát khóa hàng, thời gian DB và cập nhật nhiều bảng trong cùng transaction. Hai lớp truy cập dùng chung schema PostgreSQL, không có DB thứ hai.

Dùng `node:http` tạo server từ ứng dụng Express, Socket.IO gắn vào cùng server/cổng 5000. Chạy bằng Node process/container dài hạn. Một process là cấu hình mục tiêu của đồ án. Khóa DB vẫn bảo vệ dữ liệu khi có nhiều process, nhưng broadcast nhiều instance cần Redis adapter hoặc cơ chế pub/sub khác. Socket.IO không thu phí thư viện; máy chủ/DB có thể phát sinh phí nếu thuê cloud.

Tham khảo: [Express Routing](https://expressjs.com/en/guide/routing.html), [Express Middleware](https://expressjs.com/en/guide/using-middleware.html), [PostgreSQL Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html).

API `GET /api/auctions/rules` công bố quy chế hiện hành; `GET /api/auctions/:id/result` công bố kết quả sau chốt phiên. Tiền cọc mới lưu version và thời điểm đồng ý ở deposits.

## 3. Quy tắc nghiệp vụ

1. Một tài khoản USER có thể mua và bán; ADMIN có quyền xét duyệt. Người mua mới phải được admin xác minh thủ công trước khi tham gia. Không cho người bán tham gia phiên của mình.
2. Đơn vị tiền: VND nguyên, DB `numeric(18,0)`, API biểu diễn tiền bằng chuỗi. Server dùng BigInt khi tính toán, không dùng số thực. Input tối đa 15 chữ số; FE hiển thị số trong giới hạn an toàn.
3. Giá khởi điểm > 0, bước giá > 0, 0 ≤ cọc ≤ giá khởi điểm, kết thúc > bắt đầu. Tất cả timestamp DB có múi giờ, truyền ISO UTC; giao diện hiển thị theo thiết bị.
4. Phiên chỉ công khai và nhận người tham gia khi APPROVED. Thời điểm hợp lệ: `start_time <= clock_timestamp() < end_time`. Trạng thái SCHEDULED có thể hiển thị sau giờ bắt đầu; API luôn kiểm tra thời gian thực, đổi ACTIVE khi nhận bid đầu tiên.
5. Tham gia giữ đúng một khoản cọc/người/phiên. Số dư khả dụng giảm, locked tăng cùng transaction. Gọi tham gia lại không trừ thêm tiền.
6. Lượt đầu ≥ giá khởi điểm. Lượt tiếp ≥ giá hiện tại + bước giá. Tất cả giá phải có dạng `starting_price + k * custom_increment`, k nguyên không âm.
7. Người thắng là chủ bid hợp lệ cao nhất khi hết giờ. Không gia hạn giây cuối, không auto bid. Thứ tự xác lập tại DB khi giữ khóa phiên, không cam kết thứ tự bấm chuột giữa các thiết bị hoặc thứ tự gói tin đến mạng.
8. Khi hết giờ, hoàn cọc mọi người thua. Người thắng giữ cọc và nhận đơn thanh toán trong 24 giờ. Thanh toán trừ phần còn lại từ balance, tiêu thụ locked, cộng toàn bộ giá bán vào ví người bán; không có phí.
9. Quá hạn thanh toán: đơn EXPIRED; cọc người thắng FORFEITED, chuyển cho người bán. Đây là quy tắc giả định của đồ án cần nêu khi bảo vệ. Không tự chọn người về nhì, không tự mở phiên lại.
10. Phiên không có bid kết thúc không có đơn. Worker chạy lại sau restart sẽ xử lý các phiên/đơn đã quá hạn trong lúc server dừng.

## 4. Sơ đồ chức năng theo tác nhân

```mermaid
flowchart TB
  Guest[Khách] --> View[Xem danh mục / phiên / lịch sử]
  Guest --> Auth[Đăng ký / đăng nhập]
  Buyer[Người mua] --> Verify[Được admin xác minh]
  Buyer --> Wallet[Nạp ví demo / xem sổ ví]
  Buyer --> Join[Giữ cọc tham gia]
  Join --> Bid[Trả giá realtime]
  Buyer --> Pay[Thanh toán đơn thắng]
  Seller[Người bán] --> Create[Đăng tài sản và phiên]
  Seller --> Own[Xem phiên / đơn bán]
  Admin[Quản trị viên] --> Review[Duyệt / từ chối]
  Admin --> Verify
  Admin --> Stats[Thống kê]
  Create --> Review
```

## 5. ERD

```mermaid
erDiagram
  users ||--o{ refresh_tokens : sessions
  users ||--o{ auth_identities : oauth
  users ||--o| wallets : owns
  users ||--o{ products : sells
  categories ||--o{ products : categorizes
  products ||--o{ product_images : images
  products ||--o{ auctions : listed
  users o|--o{ auctions : winner
  auctions ||--o{ bids : accepts
  users ||--o{ bids : places
  auctions ||--o{ deposits : holds
  users ||--o{ deposits : joins
  users ||--o{ wallet_topups : requests
  wallet_topups ||--o{ wallet_topup_events : verified_callbacks
  wallet_topups o|--o| wallet_transactions : credits_once
  wallets ||--o{ wallet_transactions : ledger
  auctions o|--o{ wallet_transactions : reference
  auctions ||--o| orders : result
  users ||--o{ orders : buyer
  users ||--o{ orders : seller
  orders ||--o{ payments : paid_by
  payments ||--o{ payment_events : callbacks
  users ||--o{ watchlists : saves
  auctions ||--o{ watchlists : watched
  auctions ||--o{ auction_moderation_reviews : reviewed
  users ||--o{ auction_moderation_reviews : reviewer
  auctions ||--o{ auction_status_histories : transitions
  users ||--o{ notifications : receives
```

## 6. Sơ đồ tuần tự trả giá và xử lý đồng thời

```mermaid
sequenceDiagram
  actor U as Người mua
  participant FE as React
  participant API as Express.js
  participant DB as PostgreSQL
  participant WS as Socket.IO
  U->>FE: Xác nhận giá
  FE->>API: POST /auctions/id/join
  API->>DB: BEGIN, khóa phiên, kiểm tra điều kiện, giữ cọc
  DB-->>API: COMMIT
  FE->>API: POST /auctions/id/bids + requestKey
  API->>DB: BEGIN, SELECT auction FOR UPDATE
  Note over API,DB: Các request cùng phiên chờ khóa
  API->>DB: Kiểm tra requestKey, giờ DB, cọc, giá, bước giá
  alt Hợp lệ
    API->>DB: INSERT bid + UPDATE current_price/winner_id
    DB-->>API: COMMIT
    API->>WS: auction:updated
    WS-->>FE: auctionId + serverTime
    FE->>API: GET snapshot và lịch sử
    API-->>FE: Giá / số lượt / lịch sử mới nhất
  else Không hợp lệ
    API->>DB: ROLLBACK
    API-->>FE: 403 hoặc 409
  end
```

Khóa phiên được dùng chung bởi join, bid và settle để không có bid lọt qua thời điểm chốt phiên. Kiểm tra giờ dùng `clock_timestamp()` sau khi chờ khóa, tránh dùng `now()` cố định ở đầu transaction để chấp nhận bid đã muộn. `requestKey` UUID do client tạo: UNIQUE theo người trả giá để retry không ghi thêm bid; cùng key khác nội dung trả 409. UUID topup UNIQUE toàn cục. Thanh toán khóa đơn; xử lý lần hai trả đơn PAID mà không trừ tiền thêm.

Broadcast sau commit chỉ là tín hiệu tải snapshot, không phải log bền vững; mất tín hiệu khi process crash được phục hồi bằng polling và GET khi reconnect. sequence cho phép xem thứ tự chấp nhận. Không phát email/người dùng riêng tư trong lịch sử public.

## 7. Trạng thái

```mermaid
stateDiagram-v2
  [*] --> SCHEDULED: Tạo, approval PENDING
  SCHEDULED --> ACTIVE: APPROVED + trong giờ + bid hợp lệ
  SCHEDULED --> ENDED: Hết giờ và APPROVED, không có bid
  ACTIVE --> ENDED: Hết giờ, tạo đơn người thắng
  ENDED --> [*]
```

Approval PENDING → APPROVED hoặc REJECTED; REJECTED không xuất hiện public. CANCELLED có sẵn trong enum để mở rộng, chưa có API hủy. Các enum PaymentStatus/OrderStatus khác cũng được giữ từ schema gốc; runtime mới dùng các trạng thái đã mô tả ở trên.

## 8. API contract

Base `http://localhost:5000/api`. Thành công `{ "data": ... }`, lỗi `{ "error": "...", "details": [...] }` (details có ở lỗi Zod). Header bảo vệ: `Authorization: Bearer <token>`. Mã 401 chưa đăng nhập, 403 thiếu quyền/chưa xác minh/cọc, 404 không tìm thấy, 409 xung đột/số dư/phiên đóng, 422 input sai, 429 giới hạn request.

| Method | Route | Quyền / nội dung |
| --- | --- | --- |
| GET | /health | Kết nối DB + giờ server |
| POST | /auth/register | email, password ≥ 8 ký tự, fullName |
| POST | /auth/login | email, password; trả user và token |
| GET | /auth/me | Tài khoản hiện tại |
| POST | /auth/profile | fullName |
| POST | /auth/logout | Thu hồi token hiện tại |
| GET | /categories | Danh mục active |
| GET | /auctions?page=1&limit=50&search= | Danh sách đã duyệt, tối đa 100/trang |
| GET | /auctions/:id | Snapshot + 100 bid gần nhất giảm dần theo sequence + serverTime |
| GET | /auctions/:id/bids?page=1&limit=20 | Lịch sử phân trang, mã người tham gia ẩn danh ổn định |
| POST | /auctions | categoryId, name, condition, description, images[], startingPrice, customIncrement, depositAmount, startTime, endTime |
| GET | /me/auctions | Phiên do mình đăng, tối đa 100 |
| GET | /me/bids | 100 lượt trả giá của mình kèm tên tài sản |
| GET | /me/participations | Các phiên mình đã đặt cọc tham gia |
| GET | /me/deposits | Tiền cọc và trạng thái giữ/hoàn/khấu trừ/mất cọc |
| POST | /auctions/:id/cancel | Người bán/admin, reason; chỉ hủy khi chưa có bid, hoàn các khoản cọc |
| GET | /notifications | Thông báo có phân trang và số chưa đọc |
| POST | /notifications/read | id tùy chọn; không truyền id thì đọc tất cả thông báo của mình |
| GET | /watchlist | Danh sách theo dõi lưu DB |
| POST | /watchlist | auctionId, saved boolean |
| POST | /auctions/:id/join | Body acceptRules=true, rulesVersion hiện hành; giữ cọc trước hoặc trong phiên đã duyệt |
| POST | /auctions/:id/bids | amount chuỗi VND, requestKey UUID |
| GET | /wallet | balance, locked, 100 giao dịch gần nhất |
| POST | /wallet/topups | amount, requestKey; chỉ khi ENABLE_DEMO_TOPUP=true, tối đa 100 triệu/lượt |
| GET | /orders | Đơn mua/bán của mình, tối đa 100 |
| POST | /orders/:id/pay | Người mua, body {} |
| GET | /admin/auctions | Admin xem 100 phiên gần nhất |
| POST | /admin/auctions/:id/review | status APPROVED/REJECTED, reason |
| GET | /admin/users | Admin xem 100 tài khoản gần nhất |
| POST | /admin/users/:id/verify | verified boolean |
| GET | /admin/stats | Số user/phiên/bid, doanh số đơn PAID, số chờ duyệt |

Ví dụ tạo phiên:

```json
{
  "categoryId": "UUID-DANH-MUC",
  "name": "Đồng hồ cổ",
  "condition": "Đã sử dụng, tốt",
  "description": "Mô tả tài sản",
  "images": ["https://example.com/watch.jpg"],
  "startingPrice": "1000000",
  "customIncrement": "50000",
  "depositAmount": "100000",
  "startTime": "2026-12-04T01:00:00.000Z",
  "endTime": "2026-12-05T01:00:00.000Z"
}
```

Socket kết nối origin API, event client `auction:join` payload UUID, `auction:leave` UUID; server `auction:updated` `{auctionId,serverTime}`. Public chỉ phát tín hiệu dữ liệu công khai; ghi bid luôn qua API đã xác thực. Mỗi socket tối đa 20 lần subscribe trước khi leave; reconnect cần join lại. API custom server giới hạn POST 300/phút/IP, auth 30/phút/IP; body tối đa 64 KiB. Cấu hình tin cậy reverse proxy/rate limit tập trung cần bổ sung nếu triển khai nhiều instance.

## 9. Cài đặt và chạy

Yêu cầu Node.js 24, Docker Desktop đang chạy. PowerShell dùng `npm.cmd` nếu Execution Policy chặn npm.ps1.

```powershell
cd D:\Source\do-an\BE\auctionweb123
docker compose up -d db
cd server
Copy-Item .env.example .env
npm.cmd ci
npm.cmd run db:migrate:deploy
npm.cmd run db:seed
npm.cmd run dev
```

PostgreSQL: host localhost, port 55432, database auction, user auction, password auction_local. Chỉ bind loopback. Dữ liệu bền qua Docker volume `auctionweb123_auction_pg`. Không chạy lệnh xóa volume nếu muốn giữ dữ liệu. `.env` là cấu hình local, không commit. Đổi mật khẩu DB và tắt demo topup khi dùng tiền thật.

```powershell
cd D:\Source\do-an\FE\auctionweb123\client
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1
```

FE tại http://localhost:5173; API http://localhost:5000/api/health. `VITE_API_URL` đổi origin BE nếu cần. CORS_ORIGINS tại BE phải khớp origin FE.

Seed tạo admin@auction.local, seller@auction.local, buyer@auction.local, buyer2@auction.local. Mật khẩu lấy từ `SEED_PASSWORD` trong `.env` (mẫu local `AuctionDemo123!`). Mọi ví bắt đầu 0. Seed chỉ cho DB localhost, idempotent theo email/slug, không reset tiền hay xóa dữ liệu đã có. Chạy seed lại đặt lại mật khẩu demo. Tài khoản seed được verified; tài khoản đăng ký mới chờ admin xác minh.

Demo: đăng nhập buyer → hồ sơ → nạp tiền → mở sản phẩm → trả giá (giữ cọc tự động). Dùng hai trình duyệt/tab đăng nhập buyer và buyer2 để quan sát WebSocket. Đăng nhập seller tạo phiên ngắn theo API; admin duyệt và xác minh người mới trong trang hồ sơ. Hết giờ xem đơn ở hồ sơ, thanh toán phần còn lại từ ví; người bán nhận tiền.

Production: `npm.cmd start` trong server. Backend JavaScript chạy trực tiếp, không cần build; `npm.cmd run check` kiểm tra cú pháp source. Dockerfile đóng gói Node + Express và chạy kiểm tra source khi tạo image. Triển khai lên máy có process Node dài hạn, PostgreSQL và HTTPS; reverse proxy phải hỗ trợ Upgrade WebSocket. Chưa có máy chủ cloud được cấu hình hoặc phát hành tự động trong công việc này.

## 10. Kiểm thử và đánh giá

Chi tiết tích hợp UI, mô hình Client–Server, WebSocket, xử lý giá trùng và reconnect: [FE-API-REALTIME.md](./FE-API-REALTIME.md). Bộ Chrome E2E ở FE kiểm tra 6 kịch bản luồng lớn, gồm toast trên dialog, hai browser trả giá đồng thời, mất mạng/kết nối lại, ví/thanh toán và đăng bán/duyệt/xác minh. Bộ BE có 15 test về nghiệp vụ và API. Kịch bản mới kiểm tra quy chế, đăng ký trước giờ mở và công bố kết quả NO_BIDS. Không có lỗi JavaScript trình duyệt trong các kịch bản đã kiểm tra.

`npm.cmd test` trong server: DB local phải đã migrate, cổng test 5107 trống. Test khởi chạy Express trực tiếp, không cần build. Test tạo tài khoản/phiên riêng UUID ngẫu nhiên và dọn sau chạy. Worker test có thể xử lý phiên local đã hết hạn như worker bình thường, nên ưu tiên DB kiểm thử riêng khi phát triển thêm.

| Kịch bản | Điều kiện cần đạt |
| --- | --- |
| Chưa login / USER gọi admin | 401 / 403 |
| Input sai định dạng | 422 |
| Chưa xác minh / tự bid / thiếu cọc | Bị từ chối |
| 40 bid đồng thời cùng mức giá | Chính xác 1 accepted, còn lại 409 |
| 40 bid trong giây cuối | Chính xác 1 accepted tại cùng mức giá; bid sau deadline bị từ chối |
| Retry cùng requestKey | Một bid, trả cùng id |
| Giữ cọc lặp | Chỉ khóa một khoản tiền |
| Bid sau hạn | 409 |
| Settle lặp | Một đơn, một lần hoàn mỗi khoản cọc |
| Pay đồng thời | Một payment, một lần chuyển tiền |
| Quá hạn thanh toán | Một lần mất cọc và chuyển người bán |
| HTTP end-to-end + socket thật | Đăng ký → duyệt → verify → topup → join → bid → broadcast → logout |
| Dependency audit | npm audit cho BE và FE không có lỗ hổng ở lần kiểm tra hiện tại |

Đồng hồ FE chỉ hỗ trợ hiển thị; quyết định nhận bid thuộc server. Khi bảo vệ, bổ sung test tải ở 1 giây cuối với 50/100/500 kết nối và ghi CPU/RAM, p50/p95 latency, tỷ lệ 409 đúng nghiệp vụ, số bid accepted và giá cuối. Chưa có benchmark tải cloud trong bản bàn giao; không suy ra số người dùng tối đa từ test 40 request.

## 11. Từ điển dữ liệu chi tiết

UUID là khóa định danh, các cột `_id` là liên kết. updated_at được runtime cập nhật khi thay đổi nghiệp vụ. Prisma khai báo các model, migration SQL bổ sung CHECK để bảo vệ cả khi ghi ngoài ứng dụng. Không xóa cứng lịch sử tài chính qua API. Phần bên dưới liệt kê toàn bộ 20 bảng nghiệp vụ, từng cột, khóa, FK, CHECK và index thực tế.
