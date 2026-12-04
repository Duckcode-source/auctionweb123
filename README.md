# Sàn Đấu Giá Trực Tuyến Theo Thời Gian Thực

Hệ thống website sàn đấu giá trực tuyến đa danh mục theo thời gian thực, phục vụ đồ án tốt nghiệp ngành Công nghệ Thông tin.

## Tech Stack

- **Backend** (`server/`): Node.js + Express 5 + Socket.IO + Prisma ORM + PostgreSQL, tổ chức theo MVC (controllers / services / repositories / routes).
- **Frontend** (`client/`): React 19 + Vite + TailwindCSS v4 + React Router + Socket.IO Client.

## Cấu trúc dự án

```
Online-auction/
├── server/
│   ├── prisma/
│   │   ├── schema.prisma            # Định nghĩa model (User, Auction, Bid, WalletTransaction...)
│   │   ├── migrations/              # Các migration SQL
│   │   └── seed.js                  # Seed dữ liệu mẫu
│   └── src/
│       ├── app.js                   # Express app + routes + error handling
│       ├── server.js                # HTTP server + Socket.IO + worker
│       ├── config/prisma.js
│       ├── middleware/              # auth, error, upload
│       ├── controllers/             # auth, auction, bid, wallet, admin...
│       ├── services/                # Business logic
│       ├── repositories/            # Truy cập dữ liệu (Prisma)
│       ├── routes/
│       ├── socket/index.js          # Socket.IO server
│       └── workers/auction.worker.js# Cron worker mở/đóng phiên
└── client/
    └── src/
        ├── lib/ (api.js, socket.js, format.js)
        ├── context/AuthContext.jsx
        ├── components/Layout.jsx
        └── pages/ (Home, AuctionDetail, Login, Register, Wallet, Orders, CreateAuction, Admin...)
```

## Chạy dự án

### 1. Cấu hình database (PostgreSQL)

Tạo file `server/.env`:

```env
PORT=5000
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/dbname?schema=public"
JWT_ACCESS_SECRET="...random..."
JWT_REFRESH_SECRET="...random..."
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
CLIENT_URL="http://localhost:5173"
API_BASE_URL="http://localhost:5000"
```

### 2. Chạy migration + generate Prisma client

```sh
cd server
npm install
npx prisma generate
npx prisma migrate deploy     # áp dụng các migration (hoặc `npx prisma migrate dev`)
```

### 3. Seed dữ liệu mẫu

```sh
npm run db:seed
```

Tài khoản mẫu (mật khẩu đã băm bằng bcrypt):

| Vai trò | Email | Mật khẩu | Số dư ví |
|---|---|---|---|
| Admin | admin@auction.local | Admin@123 | — |
| Người bán | seller@auction.local | Seller@123 | — |
| Người đấu giá | alice@auction.local | Alice@123 | 100.000.000 ₫ |
| Người đấu giá | bob@auction.local | Bob@123 | 80.000.000 ₫ |

### 4. Khởi chạy backend

```sh
cd server
npm start          # nodemon src/server.js, cổng 5000
```

### 5. Khởi chạy frontend

```sh
cd client
npm install
npm run dev        # Vite dev server, cổng 5173
```

Mở trình duyệt tại http://localhost:5173.

## Kiểm thử luồng

1. **Đăng nhập** bằng `alice@auction.local / Alice@123`.
2. **Nạp tiền** vào ví tại trang `/wallet`.
3. Mở phiên đấu giá **đang diễn ra** (trạng thái "Đang đấu giá") tại trang chủ.
4. **Đặt giá** trong phòng đấu giá: mở 2 trình duyệt (Alice và Bob) để thấy giá cập nhật **theo thời gian thực** qua Socket.IO.
5. **Chống sniping (soft-close)**: đặt giá trong ~30 giây cuối, đồng hồ đếm ngược tự động gia hạn thêm 30 giây.
6. **Chống race condition**: gửi nhiều lượt đặt giá đồng thời — hàng đợi `SELECT ... FOR UPDATE` đảm bảo không ghi đè sai lệch.
7. **Mua ngay**: bấm "Mua ngay" trên phiên có giá Buy Now, đơn hàng được tạo ngay lập tức.
8. **Admin**: đăng nhập `admin@auction.local / Admin@123`, vào trang `/admin` để duyệt phiên và khóa/mở khóa tài khoản.

## API chính

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | /api/auth/register | Đăng ký |
| POST | /api/auth/login | Đăng nhập (JWT access + refresh) |
| POST | /api/auth/refresh | Làm mới access token |
| GET/PATCH | /api/auth/me | Xem/cập nhật hồ sơ |
| GET | /api/auctions | Danh sách phiên đấu giá (lọc, tìm kiếm, phân trang) |
| POST | /api/auctions | Tạo phiên đấu giá |
| POST | /api/auctions/:id/buy-now | Mua ngay |
| POST | /api/bids/auctions/:id | Đặt giá |
| GET | /api/bids/auctions/:id | Lịch sử đặt giá |
| GET | /api/wallet | Số dư ví |
| POST | /api/wallet/deposit | Nạp tiền |
| GET | /api/wallet/transactions | Lịch sử giao dịch |
| POST | /api/upload/image | Upload ảnh sản phẩm |
| GET | /api/admin/stats | Thống kê |
| GET | /api/admin/users | Quản lý user |
| PATCH | /api/admin/users/:id/status | Khóa/mở khóa user |
| GET/PATCH | /api/admin/auctions/... | Duyệt phiên đấu giá |

