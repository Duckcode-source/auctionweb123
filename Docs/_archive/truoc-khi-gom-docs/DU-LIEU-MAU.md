# Dữ liệu mẫu cho đồ án

Dữ liệu đã được nạp vào PostgreSQL local bằng `npm.cmd run db:seed:demo` trong `server/`.

| Nội dung | Số lượng mới |
| --- | ---: |
| Sản phẩm / phiên đấu giá | 48 |
| Danh mục | 6 danh mục có sẵn, 8 sản phẩm/danh mục |
| Ảnh minh họa | 96 |
| Lượt trả giá đã chấp nhận | 234 |
| Đơn đã thanh toán | 6 |
| Đơn chờ thanh toán | 6 |
| Người bán demo mới | 6 |
| Người mua demo mới | 6 |

Tại thời điểm seed có 18 phiên đang diễn ra, 6 phiên sắp bắt đầu, 12 phiên đã kết thúc, 6 phiên chờ duyệt và 6 phiên bị từ chối. Các phiên sẽ tiếp tục chạy theo thời gian thật; các con số trạng thái có thể thay đổi sau đó. Các danh mục: đồng hồ, mỹ thuật, máy ảnh, thời trang/phụ kiện, nội thất, đồ sưu tầm.

Mỗi sản phẩm có tên tiếng Việt, mô tả, câu chuyện, ảnh, thông số và thông tin giao nhận. Tên và thông tin mô phỏng để kiểm thử; ảnh chỉ minh họa, có thể không khớp phiên bản thực tế.

## Tài khoản và ví

- `admin@auction.local`: duyệt 6 phiên đang chờ và xác minh người dùng.
- `seller@auction.local`: xem các phiên mẫu do tài khoản này đăng.
- `buyer@auction.local`, `buyer2@auction.local`: được thêm tiền demo và có danh sách đã lưu/phiên tham gia.
- `demo.seller.1@auction.local` đến `demo.seller.6@auction.local`: người bán theo từng danh mục, có đơn bán mẫu.
- `demo.buyer.1@auction.local` đến `demo.buyer.5@auction.local`: người mua đã xác minh, có ví, cọc, lịch sử và kết quả mẫu.
- `demo.buyer.6@auction.local`: tài khoản chưa xác minh để thử luồng quản trị.

Mật khẩu các tài khoản mới lấy từ `SEED_PASSWORD` trong `.env`. Các tài khoản đã tồn tại được giữ nguyên mật khẩu, tên và trạng thái xác minh.

Mỗi người mua đã xác minh trong bộ mẫu được cộng **100 triệu VND demo đúng một lần**, kèm sổ giao dịch TOPUP. Không reset số dư hiện có. Giữ cọc, hoàn cọc, thanh toán và cộng ví người bán được ghi nhất quán giữa các bảng; khoản cọc người thắng chưa thanh toán vẫn ở trạng thái HELD.

## Chạy lại hoặc thêm đợt khác

```powershell
cd D:\Source\do-an\BE\auctionweb123\server
npm.cmd run db:seed:demo
```

Cùng batch `showcase-v1`: bỏ qua 48 phiên đã có, không tạo thêm bid/đơn hoặc cộng lại tiền. Không xóa, mở lại, đổi giá hoặc sửa kết quả các phiên đã tạo.

Để thêm một đợt 48 sản phẩm mới với thời gian mới:

```powershell
npm.cmd run db:seed:demo -- --batch=dot-2
```

Batch mới dùng định danh riêng; tên sản phẩm có thể giống vì cùng danh mục mô phỏng. Tài khoản và khoản cấp tiền ban đầu vẫn dùng chung, không tự cộng lại 100 triệu. Nếu số dư demo không đủ cho một đợt mới, nạp thêm từ UI ví trước khi seed.

Script chỉ chạy DB localhost, dùng một transaction và khóa advisory để tránh hai tiến trình seed chạy trùng cùng lúc. Giá hiện tại/người dẫn đầu khớp bid cuối; tổng cọc HELD khớp wallets.locked. Đã kiểm tra seed lần hai không tạo thêm dữ liệu.
