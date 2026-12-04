# VI. TRÌNH BÀY, TRIỂN KHAI VÀ KIỂM THỬ GIAO DIỆN NGƯỜI DÙNG

## 6.1. Giới thiệu

Front-end của đề tài được xây dựng cho ứng dụng đấu giá trực tuyến thương hiệu **Found**. Giao diện nhằm hỗ trợ người dùng khám phá sản phẩm, xem thông tin phiên đấu giá, lưu sản phẩm quan tâm, tham gia đặt giá mô phỏng, tạo phiên đấu giá mô phỏng và chuyển đổi ngôn ngữ.

Trong phạm vi đồ án, ứng dụng chạy hoàn toàn ở phía trình duyệt. Dữ liệu sản phẩm và một số nội dung chi tiết là dữ liệu tĩnh; trạng thái đặt giá, sản phẩm yêu thích, tài khoản tạm thời và phiếu xác thực được lưu hoặc xử lý bằng React và `localStorage`. Giao diện chưa thay thế chức năng xác thực, lưu trữ, thanh toán và đấu giá thời gian thực của máy chủ.

## 6.2. Mục tiêu front-end

- Xây dựng giao diện trực quan, nhất quán và có khả năng đáp ứng trên máy tính và thiết bị di động.
- Tổ chức luồng duyệt và tìm kiếm sản phẩm hiệu quả.
- Trình bày rõ giá hiện tại, số lượt đấu giá, thời gian còn lại và các thông tin liên quan.
- Cung cấp luồng đăng nhập/đăng ký mô phỏng, đặt giá, tạo phiên và hồ sơ người dùng.
- Hỗ trợ tiếng Anh, tiếng Việt, tiếng Trung và tiếng Nhật.
- Tách cấu trúc dữ liệu, trạng thái, bản dịch và lớp trình bày để dễ bảo trì.

## 6.3. Công nghệ sử dụng

| Thành phần | Công nghệ | Vai trò |
|---|---|---|
| Thư viện giao diện | React 19 | Xây dựng component và quản lý trạng thái |
| Công cụ chạy và đóng gói | Vite 8 | Development server và production build |
| Điều hướng | React Router DOM 7 | Điều hướng các route phía client |
| Styling | Tailwind CSS 4, CSS tùy chỉnh | Utility và các giao diện phức tạp |
| Đa ngôn ngữ | Bộ dịch riêng dạng JavaScript | Nội dung giao diện, sản phẩm và định dạng |
| Lưu trữ mô phỏng | Web Storage API | Lưu ngôn ngữ, yêu thích, phiếu đấu giá và phiên tạo |

Ứng dụng được tổ chức trong thư mục `client`; mã nguồn chính nằm tại `client/src`.

## 6.4. Kiến trúc giao diện

- `main.jsx` khởi tạo React và cung cấp `BrowserRouter`.
- `App.jsx` chứa dữ liệu mẫu, trạng thái ứng dụng, các component màn hình và xử lý tương tác.
- `i18n.js` chứa danh sách ngôn ngữ, từ điển giao diện và bản dịch dữ liệu sản phẩm.
- `App.css` định nghĩa giao diện marketplace, trang chi tiết, modal, hồ sơ và responsive.
- `index.css` thiết lập kiểu nền, font, Tailwind và trạng thái focus toàn cục.

Luồng render cơ bản:

```text
index.html
  -> main.jsx
  -> BrowserRouter
  -> App
      -> Header / Navigation
      -> Marketplace hoặc Product / Profile / Create Auction
      -> Modal Login / Signup / Bid
```

## 6.5. Các chức năng đã triển khai

### 6.5.1. Trang chủ và marketplace

Trang chủ có thanh thông báo, phần giới thiệu, danh mục và lưới sản phẩm. Người dùng có thể tìm kiếm theo tiêu đề, danh mục, người bán, tình trạng hoặc từ khóa đã dịch; lọc theo danh mục; chỉ xem sản phẩm yêu thích; và sắp xếp theo thời gian kết thúc hoặc số lượt đặt giá.

Mỗi thẻ sản phẩm hiển thị hình ảnh, tên, tình trạng, giá hiện tại, số lượt đấu giá và bộ đếm thời gian.

### 6.5.2. Trang chi tiết sản phẩm

Route `/product/:id` hiển thị thư viện hình ảnh, mô tả, người bán, mức giá, lịch sử đặt giá, chính sách giao hàng, câu chuyện và thông số kỹ thuật. Bộ đếm thời gian chuyển sang trạng thái cảnh báo khi còn dưới một giờ và trạng thái kết thúc khi hết thời gian.

### 6.5.3. Yêu thích

Người dùng có thể thêm hoặc bỏ yêu thích trong thẻ sản phẩm hoặc trang chi tiết. Danh sách yêu thích được lưu trong `localStorage`, đồng thời nút trên header cho phép lọc các sản phẩm đã lưu.

### 6.5.4. Tài khoản và đặt giá mô phỏng

Các route `/login` và `/signup` hiển thị modal xác thực. Khi đặt giá mà chưa đăng nhập, hệ thống chuyển người dùng đến trang đăng nhập. Sau khi gửi biểu mẫu hợp lệ, thao tác đặt giá có thể được thực hiện khi mức giá lớn hơn hoặc bằng mức tối thiểu.

Nút Đăng xuất xóa nhận dạng người dùng trong phiên React. Đây là luồng giao diện mô phỏng, chưa thực hiện kiểm tra thông tin đăng nhập phía máy chủ.

### 6.5.5. Hồ sơ và tạo phiên đấu giá

Route `/profile` hiển thị tên, lượt đặt giá trong phiên trình duyệt và danh sách sản phẩm do người dùng tạo. Route `/create-auction` yêu cầu đăng nhập và cung cấp biểu mẫu tiêu đề, danh mục, tình trạng, mô tả, hình ảnh, giá khởi điểm, thời lượng và thông tin xác thực.

Phiên được tạo xuất hiện trong marketplace và có route chi tiết riêng. Hồ sơ cũng cho phép chỉnh sửa tên hiển thị mô phỏng.

### 6.5.6. Đa ngôn ngữ

Người dùng có thể chọn `en`, `vi`, `zh` hoặc `ja`. Ngôn ngữ được lưu dưới khóa `found-language`; ứng dụng đồng thời cập nhật `document.documentElement.lang`, tiêu đề trang, thẻ mô tả và định dạng tiền tệ. Tiền tệ vẫn là USD; thao tác định dạng không chuyển đổi tỷ giá.

## 6.6. Thiết kế và khả năng đáp ứng

- Bố cục sử dụng chiều rộng linh hoạt, lưới thẻ và khoảng cách nhất quán.
- Menu chính chuyển thành menu di động ở màn hình nhỏ.
- Bộ lọc danh mục có thể cuộn theo chiều ngang.
- Trang chi tiết chuyển từ bố cục hai cột sang một cột trên mobile.
- Modal và điều khiển có trạng thái focus rõ ràng.
- CSS tôn trọng `prefers-reduced-motion`.
- Các nút biểu tượng có nhãn truy cập; form sử dụng thẻ label và validation của trình duyệt.

## 6.7. Kiểm thử

Các kiểm tra tối thiểu nên bao gồm:

1. Tải trang chủ và kiểm tra lưới, tìm kiếm, danh mục, bộ đếm.
2. Mở từng route `/product/:id` và kiểm tra trạng thái dữ liệu hợp lệ/không tồn tại.
3. Thêm/bỏ yêu thích, tải lại trình duyệt và xác nhận dữ liệu `localStorage`.
4. Chuyển cả bốn ngôn ngữ và kiểm tra tiêu đề, mô tả, danh mục, thông tin sản phẩm và giá.
5. Đăng nhập mô phỏng, đặt giá hợp lệ, đặt giá thấp hơn mức tối thiểu và đặt giá sau khi phiên kết thúc.
6. Tạo phiên đấu giá, kiểm tra validation và route chi tiết mới.
7. Kiểm tra ở desktop, tablet và mobile.
8. Chạy `npm run lint` và `npm run build`.

Lệnh kiểm tra trong thư mục `client`:

```sh
npm run lint
npm run build
npm run preview
```

## 6.8. Hạn chế hiện tại

Phần front-end chưa phải hệ thống thương mại điện tử hoàn chỉnh. Các hạn chế cần nêu rõ trong báo cáo:

- Không có API hoặc cơ sở dữ liệu.
- Không có xác thực tài khoản thực.
- Không có đồng bộ đấu giá nhiều người dùng.
- Không có thanh toán, hóa đơn hoặc vận chuyển thật.
- Không có kiểm duyệt phiên và xác thực sản phẩm trên máy chủ.
- Dữ liệu trong `localStorage` có thể bị người dùng thay đổi hoặc mất khi xóa dữ liệu trình duyệt.

Các chức năng trên cần được triển khai ở backend và kiểm tra lại trước khi hệ thống được đưa vào vận hành.
