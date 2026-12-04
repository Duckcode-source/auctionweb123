# Cấu trúc source sau refactor

Cập nhật 04/12/2026. BE tiếp tục MVC Express có sẵn, nhánh `feature/backend-setup`; FE ở repo `FE/auctionweb123`, nhánh `main`. Các thay đổi hiện ở working tree, chưa commit/push.

## Frontend: Duck theo page/tính năng

```text
client/src/
  App.jsx                       # providers và ứng dụng
  app/
    Application.jsx             # ghép layout, điều hướng và page
    components/                 # SiteHeader, SiteFooter chỉ dùng ở app shell
    hooks/useApplication.js     # phiên đăng nhập, watchlist, điều hướng
    styles/App.css
  pages/
    home/
      index.jsx
      api.js
      duck.js
      hooks/                    # useHome, useCatalog
      components/               # AuctionCatalog, AuctionCard
    product-detail/
      index.jsx
      api.js
      duck.js
      hooks/                    # useProductDetail, useAuction
      components/               # Gallery, Panel, History, dialogs, Rules, Outcome
    create-auction/
      index.jsx
      api.js
      duck.js
      hooks/useCreateAuction.js
      components/               # ProductFields, DeliveryFields, AuctionSettings...
    dashboard/
      index.jsx
      api.js
      duck.js
      hooks/                    # dashboard, topup, report, reconciliation
      components/               # tab, sidebar, dialogs, listing riêng dashboard
    auth/
      index.js                  # public export AuthDialog
      api.js
      duck.js
      hooks/useAuthDialog.js
      components/AuthDialog.jsx
  features/notifications/       # tính năng xuyên nhiều page
    api.js
    duck.js
    NotificationProvider.jsx
    notification-context.js
    hooks/useNotificationCenter.js
    components/NotificationCenter.jsx
  components/ui/                # Modal, Badge, Loading, Empty, Pagination...
  shared/
    api/client.js               # HTTP transport, timeout, ApiError
    auth/session.js             # sessionStorage
    lib/format.js               # định dạng tiền/ngày/trạng thái
    state/create-duck.js        # action/reducer/selector nền
    i18n/locales/               # vi, en, ja, zh tách file
    styles/features.css
```

Mỗi Duck tập hợp action, reducer và selector trong `duck.js`. Hook dùng `useReducer` để quản lý trạng thái, gọi `api.js` của module và thực hiện effect; component nhận dữ liệu/callback để hiển thị. Chưa thêm Redux store vì ứng dụng hiện dùng React hooks; Duck được áp dụng bằng reducer cục bộ theo module. Không cần Redux để bố trí source theo mô hình này. Tính năng dùng chung nhiều page như thông báo được đặt trong `features`, còn primitive UI mới đặt trong `components/ui`.

Ví dụ luồng trả giá:

```mermaid
flowchart LR
  V[BidDialog] -->|submitBid| H[useProductDetail]
  H --> A[productApi.bid]
  A --> BE[Express API]
  BE -->|accepted / conflict| H
  H -->|bidAccepted / bidEdited| D[product-detail duck]
  D --> V
  WS[useAuction: socket và snapshot] --> H
```

`product-detail/duck.js` có action theo nghiệp vụ `bidAccepted`, `bidEdited`; trạng thái retry không bị thay đổi trực tiếp từ dialog. Ref chống gửi trùng thuộc hook, component chỉ gọi `changeBidAmount`. Các setter Duck còn lại ổn định bằng `useCallback` và có dependency đầy đủ khi dùng trong effect.

Quy tắc phát triển tiếp:

1. Thêm component riêng vào `pages/<page>/components`; không đưa tab ví hoặc chi tiết sản phẩm vào global `components`.
2. Gọi HTTP qua `api.js` của page/feature; transport và token dùng `shared`.
3. Đặt state/effect/Socket.IO trong hook cùng module, action/reducer/selector ở Duck.
4. Page `index.jsx` ghép component và hook. Một page khác không import component nội bộ của page này; xuất API công khai qua `index` khi cần.
5. Toast và Modal vẫn render qua portal. Refactor không thay đổi theme Found, URL page hoặc hợp đồng WebSocket.

Các component cũ đã chuyển đến chủ sở hữu mới; không giữ hai bản triển khai song song. `shared/i18n/demo-content.js` giữ các từ điển demo cũ chưa dùng bởi catalog API, không thay dữ liệu sản phẩm DB.

## Backend: MVC và module nghiệp vụ rõ trách nhiệm

```text
server/src/
  routes/                      # bảng endpoint và quyền truy cập
  controllers/
    catalog.controller.js      # API catalog/detail/history/join/rules/result
    auction.controller.js      # API tương thích tạo/sửa phiên theo productId
  services/
    catalog.service.js         # điều phối catalog và chốt phiên trước đọc chi tiết
    auction.service.js         # nghiệp vụ MVC gốc
    bid.service.js
    order.service.js
    auction-lifecycle.service.js
  domain/
    auction-rules.js            # phương thức, deadline, bước giá, version quy chế
    auction-state.js            # trạng thái hiển thị theo duyệt/thời gian
  validators/
    common.validator.js        # UUID, tiền nguyên, phân trang
    auth.validator.js
    auction.validator.js       # input tạo phiên đầy đủ
    legacy-auction.validator.js # parsing input tương thích MVC gốc
  repositories/
    catalog.repository.js
    realtime-bid.repository.js
    deposit.repository.js      # giữ cọc, hủy/hoàn cọc
    auction-settlement.repository.js
    order-payment.repository.js
    auction-lifecycle.repository.js
    auction/locking.js         # khóa phiên và kiểm thời gian mở
    wallet/ledger.js           # ghi sổ ví trong cùng transaction
    realtime-auction.repository.js # facade tương thích cho script/test cũ
  config/                      # DB, Prisma, CORS
  realtime/                    # Socket.IO và sự kiện sau commit
  workers/                     # lịch chạy chốt phiên/hết hạn
```

Luồng: **route → controller → service → repository → DB**. `domain` chứa quy tắc dùng chung; validator kiểm định dạng; repository giữ transaction và điều kiện phụ thuộc dữ liệu sau khi khóa hàng. Không chuyển SQL lên controller hoặc FE.

`realtime-auction.repository.js` trước đây chứa nhiều nghiệp vụ nay chỉ re-export các repository chuyên trách; runtime service import thẳng module cần dùng. `lib/auction.js` giữ tương thích cho script/test trước đó, không chứa bản sao logic. Các router Express dư song song của route đã có bảng endpoint được bỏ; `routes/express-router.js` là nơi đăng ký endpoint thực và bắt buộc xác thực/phân quyền.

Đăng ký cọc và sửa phiên cùng khóa hàng auction. Khi đã có cọc, không sửa cấu hình phiên kể cả phiên chưa mở; khi không có cọc, sửa vẫn đưa về chờ duyệt như trước. Giá được kiểm lại với thời gian DB ngay trong câu INSERT, bảo đảm thời điểm ghi bid trước giờ đóng.

## Database và API cần chú ý khi cập nhật

Migration `20261204000000_deposit_rules_acceptance` thêm `deposits.rules_version` và `rules_accepted_at`. Hai cột phải cùng NULL hoặc cùng có giá trị. Dữ liệu cũ để NULL, không tự tạo bằng chứng người dùng đã đồng ý.

```sh
cd server
npm run db:migrate:deploy
npm run db:generate
npm run check
npm test
```

`POST /api/auctions/:id/join` cần body mới:

```json
{"acceptRules":true,"rulesVersion":"2026-12-04"}
```

Lấy version qua `GET /api/auctions/rules` hoặc `detail.rules.version`, không hardcode khi viết client mới. FE đã gửi đúng sau khi người dùng chọn đồng ý; thiếu hoặc khác version trả 422. Phiên APPROVED chưa bắt đầu được đăng ký cọc, nhưng bid vẫn bị chặn trước giờ mở. Hai API mới là `GET /api/auctions/rules` và `GET /api/auctions/:id/result` (chỉ có kết quả khi chốt ENDED).

## Kiểm tra hồi quy

BE có 15 test, gồm nghiệp vụ tiền/cọc, 40 bid đồng thời, API/Socket.IO thật, VNPAY callback, đăng ký trước giờ mở, yêu cầu quy chế, khóa sửa khi có cọc và kết quả không có bid.

FE: `npm run lint` bật cả `no-undef`, `no-unused-vars` và kiểm tra hooks; `npm run build`; `npm run test:e2e` có 6 kịch bản Chrome, gồm xác nhận quy chế/đăng ký sớm/kết quả bên cạnh các luồng cũ. E2E chỉ chạy dữ liệu local và dọn fixture sau khi chạy. Bản sandbox chưa được kiểm thử với merchant VNPAY thực.

Đối chiếu nguồn nghiệp vụ và các quyết định phạm vi: [DOI-CHIEU-NGHIEP-VU-DAU-GIA.md](./DOI-CHIEU-NGHIEP-VU-DAU-GIA.md).
