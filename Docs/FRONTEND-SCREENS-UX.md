# Màn hình và Trải nghiệm Người dùng

## Nguyên tắc giao diện

Giao diện sử dụng nền trắng ngà, màu xanh đậm cho chữ và màu cam đất làm điểm nhấn. Font nội dung là DM Sans; font tiêu đề là DM Serif Display. Hệ thống spacing được áp dụng ổn định và trạng thái hover/focus được thiết kế riêng cho nút, liên kết và ô nhập liệu.

## Header và điều hướng

Header có thương hiệu Found, liên kết Explore/How it works/Community, bộ chọn ngôn ngữ, nút yêu thích, nút tạo phiên và khu vực tài khoản. Trên màn hình mobile, menu chính có thể mở hoặc đóng; bộ lọc danh mục chuyển sang cuộn ngang.

Header thay đổi trạng thái tài khoản:

- Chưa đăng nhập: nút Sign in.
- Đã đăng nhập: tên người dùng, liên kết Profile và nút Sign out.

## Marketplace

Marketplace gồm hero introduction, điểm giới thiệu dịch vụ, thanh tìm kiếm, danh mục và danh sách thẻ đấu giá.

Mỗi thẻ hiển thị:

- Hình ảnh sản phẩm.
- Tên và tình trạng.
- Giá hiện tại.
- Số lượt đặt giá.
- Bộ đếm thời gian.
- Nút yêu thích.
- Nút đặt giá hoặc xem chi tiết.

Danh sách hỗ trợ tìm kiếm nhiều từ khóa, lọc danh mục, lọc yêu thích và sắp xếp.

## Trang chi tiết

Trang chi tiết gồm:

1. Breadcrumb quay lại marketplace.
2. Hình ảnh chính và thumbnail.
3. Tên, danh mục, tình trạng và mô tả.
4. Thông tin người bán và trạng thái xác thực.
5. Giá hiện tại, số lượt đặt giá và giá đề nghị.
6. Bộ đếm thời gian.
7. Nút đặt giá và lưu yêu thích.
8. Câu chuyện sản phẩm và thông số.
9. Thông tin giao hàng/giới thiệu demo.

Sản phẩm không tồn tại hiển thị trạng thái not-found thay vì trang trống.

## Modal đăng nhập và đăng ký

Modal sử dụng semantics dialog, nút đóng và có thể đóng bằng nút backdrop. Form dùng native label và validation của trình duyệt. Mật khẩu yêu cầu tối thiểu 8 ký tự.

Khi người dùng truy cập `/profile` hoặc `/create-auction` mà chưa đăng nhập, ứng dụng điều hướng sang `/login` và giữ route đích để quay lại sau bước xác thực mô phỏng.

## Modal đặt giá

Modal nhận sản phẩm, giá hiện tại và mức đặt giá tối thiểu. Giao diện hiển thị lỗi nếu:

- Giá không phải số nguyên an toàn.
- Giá thấp hơn mức tối thiểu.
- Phiên đã kết thúc.
- Người dùng chưa đăng nhập.

## Hồ sơ

Trang hồ sơ cho phép chỉnh sửa tên hiển thị mô phỏng, xem các phiên đã lưu, danh sách lượt đặt giá trong phiên và sản phẩm do người dùng tạo.

## Tạo phiên

Form tạo phiên có kiểm tra:

- Tên, danh mục, tình trạng và mô tả.
- URL hình ảnh.
- Giá khởi điểm.
- Thời lượng.
- Tùy chọn xác thực.
- Provider, số chứng thư và URL chứng nhận nếu yêu cầu xác thực.

Thông tin được tạo ở client và lưu trong `localStorage`.

## Khả năng truy cập

- Tất cả nút biểu tượng có nhãn truy cập.
- Form có `label` hoặc `aria-label`.
- Link, nút và ô nhập liệu có `:focus-visible`.
- Dialog có nút đóng rõ ràng.
- Màu nền và chữ có độ tương phản cao cho thông tin đấu giá quan trọng.
- `prefers-reduced-motion` được hỗ trợ để giảm chuyển động.
