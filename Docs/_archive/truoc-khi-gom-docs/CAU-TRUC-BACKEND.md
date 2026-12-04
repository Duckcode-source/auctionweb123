# Cấu trúc backend MVC

Chi tiết refactor BE/FE và Duck: [REFACTOR-DUCK-MVC.md](./REFACTOR-DUCK-MVC.md).

Source chính: `server/src`. Giữ nền MVC đã có và bổ sung module theo cùng cách tổ chức.

```text
server/
  src/
    server.js                Bootstrap HTTP + Socket.IO + worker
    app.js                   Cấu hình Express, CORS, giới hạn request, middleware lỗi
    routes/                  Định nghĩa endpoint và quyền truy cập
    controllers/             Đọc request, validate, trả response
    services/                Điều phối nghiệp vụ
    repositories/            Prisma/SQL, khóa hàng và transaction
    domain/                  Quy tắc giá/quy chế và trạng thái phiên dùng chung
    validators/              Schema Zod, kiểm tra tiền/thời gian/UUID
    middleware/              Giới hạn request, xử lý lỗi HTTP
    config/                  Kết nối Prisma và pg
    realtime/                Sự kiện socket sau commit
    workers/                 Chốt phiên và xử lý đơn hết hạn
    utils/                   Response, lỗi nghiệp vụ, mật khẩu
  prisma/                    Schema và migration dùng chung
  tests/                     Kiểm thử nghiệp vụ và HTTP/WebSocket
  lib/                       Export chuyển tiếp cho các import trước đây
```

Luồng request:

```mermaid
flowchart LR
  E[Express app] --> R[src/routes]
  R --> A[Xác thực và phân quyền]
  A --> C[Controller]
  C --> S[Service]
  S --> P[Repository]
  P --> D[(PostgreSQL)]
```

`src/routes/index.js` tập hợp endpoint của từng module. `src/routes/express-router.js` đăng ký các endpoint vào Express Router. Quyền `public`, `optional`, `user`, `admin` được khai báo ở route và kiểm tra trước khi gọi controller. `req.user` luôn lấy từ token và DB, không lấy userId/role từ body.

Các module được mở rộng:

| Module | Controller / service / repository |
| --- | --- |
| Đăng nhập, tài khoản | auth.controller, auth.service, auth.repository |
| Phiên, chi tiết, lịch sử | catalog.controller, catalog.service, catalog.repository |
| Trả giá | bid.controller, bid.service, realtime-bid.repository |
| Ví, cọc, phiên tham gia | wallet.controller, wallet.service, wallet.repository |
| Đơn và thanh toán ví | order.controller, order.service, order.repository + order-payment.repository |
| Duyệt, xác minh, thống kê | admin.controller, admin.service, admin.repository |
| Thông báo | notification.controller, notification.service, notification.repository |
| Theo dõi | watchlist.controller, watchlist.service, watchlist.repository |

Các repository/controller/service Prisma có sẵn được giữ. `realtime-auction.repository.js` là facade tương thích. Các transaction được chia sang deposit.repository, realtime-bid.repository, auction-settlement.repository, order-payment.repository và auction-lifecycle.repository. Runtime service import trực tiếp repository chuyên trách. Các điều kiện phụ thuộc dữ liệu phải được kiểm tra trong transaction sau khi có khóa hàng, tránh kiểm tra ngoài transaction rồi cập nhật dữ liệu đã cũ.

Các API cũ quản lý danh mục, sản phẩm, hồ sơ, chi tiết đơn và payment vẫn được đăng ký. Đường cũ `POST /api/bids/auctions/:auctionId` và đường mới `POST /api/auctions/:auctionId/bids` cùng đi vào controller trả giá đã xác thực; cả hai yêu cầu `requestKey` UUID và cọc hợp lệ. Đường hủy/duyệt cũ cũng đi qua luồng mới để không bỏ qua hoàn cọc và thông báo.

Mở rộng chức năng: khai báo validator → thêm truy vấn repository → viết service → nối controller → đăng ký route. `lib` chỉ là import chuyển tiếp; nghiệp vụ được phát triển trong `src`.

Chạy: `npm.cmd run dev` tại `server` (Node watch, entry `src/server.js`); production: `npm.cmd start`. Kiểm tra: `npm.cmd run check`, `npm.cmd test`. Backend JavaScript không cần bước biên dịch/build. `npm ci` tự generate Prisma Client qua postinstall. Migration vẫn phải chạy riêng bằng `npm.cmd run db:migrate:deploy`.
