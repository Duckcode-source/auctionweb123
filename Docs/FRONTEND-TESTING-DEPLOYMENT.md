# Kiểm thử, Tối ưu và Triển khai

## Kiểm thử thủ công

### Nghiệm thu marketplace

- Trang chủ tải đúng trong trình duyệt.
- Tìm kiếm theo tên và tên dịch.
- Lọc theo danh mục.
- Lọc chỉ sản phẩm yêu thích.
- Sắp xếp theo kết thúc hoặc số lượt đặt giá.
- Bộ đếm thay đổi sau mỗi giây.

### Nghiệm thu chi tiết

- Mở đúng lot theo `/product/:id`.
- Chuyển thumbnail hình ảnh.
- Hiển thị giá, lịch sử, thông tin giao hàng và thông số.
- Kiểm tra route với ID không tồn tại.
- Kiểm tra trạng thái hết giờ.

### Nghiệm thu tài khoản và đặt giá

- Route `/login` và `/signup` mở modal.
- Validation form hoạt động đúng.
- Người dùng chưa đăng nhập bị chuyển sang login trước khi đặt giá.
- Mức bid hợp lệ làm thay đổi giá và số lượt.
- Mức bid thấp hoặc phiên kết thúc không tạo bid.
- Đăng xuất xóa nhận dạng hiện tại.

### Nghiệm thu tạo phiên

- Chưa đăng nhập không thể truy cập `/create-auction`.
- Form validation ngăn dữ liệu thiếu.
- Lot mới xuất hiện trong grid và chi tiết.
- Thông tin xác thực được lưu trong localStorage.

### Nghiệm thu đa ngôn ngữ

Chuyển mỗi ngôn ngữ `en`, `vi`, `zh`, `ja` và kiểm tra:

- Document `lang`.
- Nhãn và button.
- Nội dung lot.
- Thông báo toast và empty-state.
- Tiêu đề và thẻ meta.
- Định dạng USD.

## Responsive và accessibility

Kiểm tra ít nhất ba nhóm kích thước:

- Desktop: 1440 px trở lên.
- Tablet: khoảng 721–1050 px.
- Mobile: 390–720 px.

Kiểm tra:

- Menu không che nội dung.
- Không có tràn ngang ngoài vùng cuộn danh mục.
- Trang chi tiết chuyển đúng thành một cột.
- Nút và modal có thể dùng bằng bàn phím.
- Focus ring xuất hiện ở link, button và input.
- Reduced motion không gây chuyển động dư thừa.

## Câu lệnh chất lượng

Trong thư mục `client`:

```sh
npm install
npm run lint
npm run build
npm run preview
```

- `npm run dev`: chạy development server.
- `npm run lint`: chạy Oxlint.
- `npm run build`: tạo bundle production trong `client/dist`.
- `npm run preview`: chạy thử bản build.

## Triển khai

### Build

```sh
cd client
npm install
npm run build
```

Thư mục `client/dist` chứa trang tĩnh cần deploy.

### SPA fallback

Vì ứng dụng dùng route phía client, hosting production cần chuyển các request như `/product/123`, `/login` hoặc `/profile` về `/index.html` khi không tìm thấy tài nguyên tĩnh.

### Tài nguyên bên ngoài

Ứng dụng tải font từ Google Fonts và ảnh Unsplash. Khi triển khai cần xác nhận môi trường có mạng và có thể phục vụ ngoài mạng; nếu cần, có thể lưu tài nguyên tĩnh nội bộ để tăng tính ổn định.

### Production theo giai đoạn phát triển

Trong giai đoạn đồ án, triển khai front-end prototype là đủ. Trước khi vận hành thật, cần thay `localStorage`/dữ liệu tĩnh bằng API, bổ sung xác thực, persistence, thanh toán, CORS/CSP, logging và giám sát.
