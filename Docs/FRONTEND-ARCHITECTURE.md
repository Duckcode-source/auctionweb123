# Kiến trúc và Công nghệ Front-end

## Công nghệ

Ứng dụng sử dụng React 19 kết hợp Vite 8 làm nền tảng phát triển. React Router DOM thực hiện điều hướng phía client; Tailwind CSS và CSS tùy chỉnh chịu trách nhiệm trình bày; bộ dịch JavaScript tự triển khai hỗ trợ đa ngôn ngữ.

Các thành phần chính:

```text
client/
  index.html
  vite.config.js
  package.json
  src/
    main.jsx
    App.jsx
    App.css
    index.css
    i18n.js
    assets/
```

## Tổ chức mã nguồn

`main.jsx` tạo root React, import stylesheet chung và bao ứng dụng trong `BrowserRouter`.

`App.jsx` là module trung tâm của prototype. Module này chứa dữ liệu lot, danh mục, chi tiết sản phẩm, icon SVG, hàm định dạng, component thẻ/card, trang chi tiết, modal đặt giá, modal xác thực, hồ sơ và form tạo phiên. Việc gom nhiều component trong một file giúp prototype dễ chạy trong giai đoạn đồ án, nhưng nên tách theo feature nếu dự án phát triển.

`i18n.js` tách nội dung ngôn ngữ khỏi component:

- `supportedLanguages`: mã, nhãn hiển thị và locale định dạng.
- `translations`: chuỗi giao diện.
- `localizedLots`: tiêu đề và tình trạng theo từng ngôn ngữ.
- `localizedProductDetails`: mô tả, câu chuyện và thông số sản phẩm.

`App.css` bao gồm khoảng 3.000 dòng kiểu cho desktop và mobile. `index.css` thiết lập Tailwind, font, màu nền và focus. `vite.config.js` kích hoạt React và Tailwind plugin.

## Điều hướng

Ứng dụng không sử dụng React Router đầy đủ qua từng component route mà xác định đường dẫn hiện tại bằng `useLocation()` và hiển thị nội dung tương ứng trong `App`. Các route chính:

| Route | Chức năng |
|---|---|
| `/` | Marketplace và danh sách đấu giá |
| `/product/:id` | Chi tiết một lot |
| `/login` | Modal đăng nhập mô phỏng |
| `/signup` | Modal đăng ký mô phỏng |
| `/profile` | Hồ sơ người dùng |
| `/create-auction` | Tạo phiên đấu giá |
| Đường dẫn khác | Trạng thái không tìm thấy |

Đối với triển khai production, máy chủ hoặc dịch vụ hosting cần rewrite các URL không phải tài nguyên tĩnh về `index.html` để tải thẳng trang client-side.

## Luồng dữ liệu

```text
Nguồn dữ liệu tĩnh (App.jsx / i18n.js)
              |
              v
React state + useMemo
              |
              v
Component render + sự kiện người dùng
              |
              v
localStorage (một số dữ liệu mô phỏng)
```

Trạng thái chính bao gồm danh mục đang chọn, từ khóa tìm kiếm, kiểu sắp xếp, danh sách yêu thích, dữ liệu đấu giá, thời gian còn lại, ngôn ngữ, nhận dạng người dùng hiện tại và danh sách lot do người dùng tạo.

## Hướng mở rộng

- Tách `App.jsx` thành các thư mục `components`, `pages`, `services`, `hooks` và `data`.
- Thay dữ liệu tĩnh bằng React Query hoặc service API.
- Dùng schema validation cho biểu mẫu.
- Dùng WebSocket hoặc Server-Sent Events cho cập nhật giá thời gian thực.
- Dùng test runner cho unit test và end-to-end test.
