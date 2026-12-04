# Nghiên cứu và đối chiếu nghiệp vụ đấu giá

Ngày rà soát: 04/12/2026. Mục tiêu là chọn quy tắc nhất quán cho sàn đồ án, đối chiếu source và sửa sai lệch; không mặc định mọi sàn đấu giá phải dùng cùng một thuật toán.

## 1. Các mô hình cần phân biệt

| Mô hình | Cách xác định giá/người thắng | Áp dụng tại web |
| --- | --- | --- |
| Trả giá lên công khai (English/ascending) | Người mua tăng giá, người có giá hợp lệ cao nhất thắng; trả giá đã xác nhận | Có: trả thủ công, trong thời gian công bố |
| Đặt giá xuống (Dutch/descending) | Giá được hạ dần; người đầu tiên chấp nhận mua ở mức hiện tại thắng | Chưa áp dụng; cần luồng giảm giá riêng |
| Bỏ giá kín, trả giá thứ nhất | Các giá không công khai trước khi mở; người thắng trả giá mình đưa ra | Chưa áp dụng; không tương thích lịch sử realtime công khai |
| Bỏ giá kín, trả giá thứ hai (Vickrey) | Người cao nhất thắng, thanh toán theo giá thứ hai | Chưa áp dụng; không được lấy giá thứ hai để tính đơn của mô hình hiện tại |

Nguồn lý thuyết: [Royal Swedish Academy of Sciences, nền tảng khoa học Nobel Kinh tế 2020](https://www.nobelprize.org/uploads/2020/09/advanced-economicsciencesprize2020.pdf). Những mô hình này khác nhau về thông tin người mua nhìn thấy và số tiền người thắng phải trả.

Đấu giá trực tuyến là cách tổ chức qua mạng, không đồng nghĩa với trả giá tự động. GSA cũng phân biệt giao dịch online với hình thức bỏ giá kín và đấu giá trực tiếp. [GSA — Methods of sales](https://www.gsa.gov/buy-through-us/government-property-for-sale-or-lease/office-of-personal-property-management/for-citizens-seeking-surplus-property/methods-of-sales).

## 2. Biến thể của các sàn thực tế

eBay cho người mua đặt mức tối đa, rồi hệ thống tăng giá thay họ trong giới hạn đó. Đây là cơ chế proxy/automatic bidding; không được gọi ô nhập giá hiện tại của đồ án là “giá tối đa tự động”. [eBay — Automatic bidding](https://www.ebay.com/help/buying/auctions-bidding/bidding-works?id=4014).

Reserve price là giá tối thiểu để người bán đồng ý bán và có thể khác giá mở đầu. Có sàn cho đặt reserve riêng; cao nhất nhưng chưa đạt reserve vẫn không mua được. Web hiện dùng **giá khởi điểm làm mức tối thiểu chấp nhận bán**, không có reserve ẩn riêng. [eBay — Reserve prices](https://www.ebay.com/help/buying/bidding/reserve-prices-work?id=4018).

Sotheby’s công bố quy tắc riêng về bước giá, ưu tiên giá tối đa đến trước khi bằng nhau, đặt cọc và gia hạn cuối phiên: một số timed auction kéo dài khi có giá ở phút cuối. Điều đó không khiến cơ chế đóng đúng giờ của đồ án sai; hai cơ chế phải được công bố rõ và không pha trộn giữa phiên. [Sotheby’s — Guide for Buyers, Online Only Auctions và Deposits](https://sothebyshelp.freshdesk.com/en/support/solutions/articles/44002518078-guide-for-buyers-global).

## 3. Quy chế chọn cho đồ án

- Một sản phẩm được bán theo phiên trả giá lên thủ công. Khách xác nhận đúng số tiền muốn trả; giá không tự tăng thay họ.
- Chấp nhận giá đầu bằng giá khởi điểm hoặc cao hơn theo số nguyên bước; các lần sau phải ít nhất giá hiện tại cộng một bước. Các mức luôn nằm trên lưới `startingPrice + n × customIncrement`.
- Đóng đúng `end_time`, không gia hạn tự động. Thời gian DB và thứ tự server chấp nhận quyết định, không phải đồng hồ hay thời điểm click trên máy người dùng.
- Hai request cùng giá: transaction khóa auction; chỉ một request ghi trước hợp lệ, request sau xung đột 409. Không bốc thăm cho cùng giá.
- Phiên đã duyệt cho giữ cọc trước giờ mở. Chỉ nhận bid trong thời gian `[start_time, end_time)`.
- Đọc và đồng ý version quy chế trước khi tạo cọc mới. Cọc người thua được hoàn vào ví nội bộ khi chốt; cọc thắng dùng thanh toán. Hạn trả 24 giờ và mất cọc chuyển người bán là chính sách mô phỏng của đồ án.
- Có một người đặt giá hợp lệ vẫn có thể thắng trong mô hình sàn này. Không tự chọn người thứ hai khi người thắng không thanh toán.
- Phí sàn bằng 0; phí giao nhận thỏa thuận theo thông tin sản phẩm. Tiền demo/sandbox không phải tiền ngân hàng thật.

Đây là quyết định thiết kế của dự án. Không gán hạn trả tiền, tỷ lệ cọc hoặc điều kiện một người thắng của dự án thành quy tắc chung của mọi nhà đấu giá.

## 4. Kết quả đối chiếu với source

| Nội dung | Trước rà soát | Sau rà soát / vị trí kiểm chứng |
| --- | --- | --- |
| Công bố phương thức | Các quy tắc rải rác trong UI | `domain/auction-rules.js`; API rules; component `AuctionRules` ghi rõ thủ công, đúng giờ, không proxy |
| Cách tính giá tối thiểu | Repository và snapshot tự tính | `nextBidMinimum`, `assertBidAmount` dùng chung ở domain; snapshot và bid thống nhất |
| Xử lý cùng giá | Có khóa DB, cần giữ khi refactor | Giữ `FOR UPDATE`, thứ tự sequence; test 40 request đồng thời |
| Ghi bid sát giờ đóng | Kiểm giờ sau khi khóa, rồi còn các câu query khác | Thêm kiểm thời gian ngay trong INSERT, dùng một mốc `clock_timestamp` cho thời điểm ghi và hạn chấp nhận |
| Đăng ký trước phiên | Chỉ cho join sau giờ mở | Cho giữ cọc khi APPROVED và chưa kết thúc; `ensureOpen` vẫn chặn bid trước giờ mở |
| Đồng ý quy chế | Chưa lưu | Checkbox bắt buộc ở FE; BE yêu cầu đúng version; thêm version/thời điểm vào deposits, không bịa dữ liệu cũ |
| Sửa cấu hình khi đã có cọc | Chặn theo bid/thời gian, chưa xét cọc | Chặn cả deposits; update và join cùng khóa auction, tránh đổi điều kiện sau đăng ký |
| Kết quả công khai | Có trạng thái/giá/lịch sử nhưng chưa có phần kết quả riêng | API result + `AuctionOutcome`: kết quả, mã người thắng, giá, thời điểm, số người/số bid; không công khai email |
| Không ai đặt giá | Có hoàn cọc nhưng chưa rõ ở UI | Công bố NO_BIDS, không tạo đơn, hoàn người đã giữ cọc; E2E kiểm tra số dư quay lại |
| Thắng/thua, thanh toán, retry | Có nghiệp vụ ví và worker | Giữ nguyên transaction và test hồi quy; chia repository để dễ kiểm tra |
| Proxy bidding, reserve ẩn, Dutch, sealed bid | Chưa triển khai | Giữ ngoài phương thức đang công bố; không thêm nửa vời vào thuật toán thủ công |

## 5. Đối chiếu bối cảnh Việt Nam

Cổng Chính phủ công bố [Nghị định 172/2024/NĐ-CP](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-172-2024-nd-cp-43688/53926.htm) về hướng dẫn Luật Đấu giá tài sản sửa đổi. Các cuộc đấu giá tài sản thuộc pháp luật chuyên ngành phải kiểm tra quy chế, tư cách tổ chức, tài sản và quy định đang có hiệu lực cho trường hợp cụ thể.

Bản này là mô phỏng sàn giao dịch đồ án, chưa tự nhận là hệ thống tổ chức đấu giá tài sản được cấp phép. Admin xác minh thủ công không tương đương định danh pháp lý; ví nội bộ không phải tài khoản ký quỹ ngân hàng; kết quả hiển thị không phải biên bản có chữ ký số. Vì vậy không áp tự động một tỷ lệ cọc, điều kiện số người hay cơ chế gia hạn của một cuộc đấu giá pháp lý cụ thể lên tất cả sản phẩm trong DB mẫu.

Nếu đổi mục tiêu sang triển khai đấu giá tài sản theo quy trình pháp lý, cần đặc tả riêng loại tài sản/quy chế, hồ sơ và hạn đăng ký, định danh, tổ chức điều hành, tài khoản tiền đặt trước, biên bản/chữ ký số, thông báo và xử lý sự cố. Đây là mở rộng phạm vi, không phải các chức năng đã được xác nhận hoàn thành trong bản đồ án.

## 6. Kiểm thử và tài liệu liên quan

- `server/tests/auction.test.mjs`: đăng ký sớm, đồng ý quy chế, giá/bước, race, refund/payment/expiry, hạn đóng.
- `server/tests/http.test.mjs`: quyền truy cập, version quy chế, chặn sửa sau cọc, API kết quả, báo cáo/CSV.
- `client/tests/e2e/auction.spec.js`: 6 kịch bản trên Chrome; case mới kiểm tra nút giữ cọc khóa trước khi tick, đăng ký sớm, không cho bid sớm, NO_BIDS và hoàn cọc.
- [Cấu trúc Duck/MVC](./REFACTOR-DUCK-MVC.md), [thanh toán/quản trị](./THANH-TOAN-QUAN-TRI.md), [schema và diagram](../../../BE/auctionweb123/Docs/BAO-CAO-HE-THONG.md).
