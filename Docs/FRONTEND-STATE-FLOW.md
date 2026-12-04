# Trạng thái, Dữ liệu và Luồng Tương tác

## Dữ liệu và trạng thái

Tập lot trong `App.jsx` là dữ liệu tĩnh, gồm:

- ID và tên lot.
- Danh mục và tình trạng.
- Giá khởi điểm hoặc giá hiện tại.
- Người bán.
- Hình ảnh.
- Thời lượng hoặc deadline.
- Badge và thông tin chi tiết.

`auctionState` gom dữ liệu đặt giá của ứng dụng:

```text
auctionState
  ├── bids: giá hiện tại theo lot ID
  ├── bidCounts: số lượt đặt giá theo lot ID
  └── bidHistory: lịch sử đặt giá theo lot ID
```

Các state UI khác gồm ngôn ngữ, danh mục, từ khóa tìm kiếm, kiểu sắp xếp, yêu thích, người dùng đăng nhập, modal đặt giá, menu mobile và thông báo toast.

## Bộ đếm thời gian

Khi khởi tạo, ứng dụng tính thời gian còn lại từ `endsAt` hoặc `endsIn`. `useEffect` giảm mỗi giá trị còn lại mỗi giây bằng `setInterval`.

- Giá trị lớn hơn 3600 giây hiển thị dạng giờ:phút:giây.
- Giá trị dưới một giờ sử dụng kiểu cảnh báo.
- Giá trị bằng 0 hiển thị trạng thái đã kết thúc.
- Hành động đặt giá bị chặn khi thời gian còn lại bằng 0.

## Tìm kiếm và lọc

Luồng render danh sách lot:

```text
allLots
  -> lọc danh mục
  -> lọc từ khóa
  -> lọc yêu thích
  -> sắp xếp
  -> visibleLots
```

Từ khóa được tìm trong tiêu đề, danh mục, người bán, tình trạng và dữ liệu bản địa hóa. Đối tượng `useMemo` tránh tính toán lại toàn bộ danh sách khi state không liên quan thay đổi.

## Yêu thích

Nút yêu thích gọi `toggleFavorite(id)` để thêm hoặc bỏ ID lot khỏi mảng favorites. State được lưu vào `found-saved-lots`.

## Đặt giá

Luồng đặt giá:

```text
Nhấn Bid
  -> Kiểm tra đã đăng nhập
  -> Kiểm tra phiên còn hiệu lực
  -> Mở modal
  -> Kiểm tra mức tối thiểu
  -> Cập nhật auctionState
  -> Đóng modal và hiển thị toast
```

Mức tối thiểu hiện tại là $25 trên giá hiện tại. Hệ thống cũng lưu tối đa 100 bản ghi lịch sử cho mỗi lot trong state demo.

## Tạo phiên

`createAuction(values)` tạo lot mới ở phía client, gán ID theo `Date.now()` kết hợp số lot hiện tại, tính deadline, khởi tạo auction state và lưu lot cùng thông tin xác thực nếu có.

## Lưu trữ localStorage

| Khóa | Dữ liệu |
|---|---|
| `found-language` | Mã ngôn ngữ |
| `found-saved-lots` | Danh sách ID lot yêu thích |
| `found-demo-auction-state` | Giá, số lượt và lịch sử đặt giá |
| `found-created-lots` | Lot do người dùng tạo |
| `found-verifications` | Phiếu xác thực sản phẩm |

Các phép ghi được thực hiện trong `useEffect` và có xử lý ngoại lệ khi không thể truy cập Storage. Dữ liệu chỉ tồn tại trong trình duyệt; không được xem là nguồn dữ liệu đáng tin cậy.
