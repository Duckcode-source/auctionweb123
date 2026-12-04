# Hệ thống đấu giá trực tuyến Found

## Website này giải quyết việc gì?

Found giúp người bán đăng sản phẩm để nhiều người mua cùng trả giá trong một khoảng thời gian. Mức giá hợp lệ cao nhất được máy chủ ghi nhận trước giờ kết thúc sẽ thắng. Người thắng thanh toán đơn; những người không thắng được hoàn tiền cọc vào ví của website.

Ví dụ: một chiếc đồng hồ có giá khởi điểm 1.000.000đ, bước giá 50.000đ và cọc 100.000đ. Lượt đầu có thể trả 1.000.000đ. Khi đã có người trả mức đó, người tiếp theo cần trả ít nhất 1.050.000đ. Nếu thắng ở 1.200.000đ, người mua dùng 100.000đ cọc và trả thêm 1.100.000đ từ ví.

Đây là hệ thống phục vụ đồ án. Tiền nạp demo và tiền qua VNPAY Sandbox đều là tiền thử nghiệm. Website chưa được triển khai để xử lý tiền ngân hàng thật.

## Những ai sử dụng hệ thống?

| Người sử dụng        | Có thể làm gì?                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------ |
| Khách chưa đăng nhập | Xem sản phẩm, điều kiện phiên, giá và lịch sử trả giá công khai.                           |
| Người mua            | Đăng nhập, được xác minh, nạp ví, đăng ký cọc, trả giá, xem kết quả và trả tiền đơn thắng. |
| Người bán            | Đăng sản phẩm, đặt điều kiện phiên, chờ duyệt và theo dõi đơn bán.                         |
| Quản trị viên        | Duyệt/từ chối phiên, ghi lý do, xác minh tài khoản và xem báo cáo.                         |

Một tài khoản thông thường có thể vừa mua vừa bán. Người bán không được trả giá cho sản phẩm của chính mình.

## Một phiên đấu giá diễn ra như thế nào?

1. **Người bán đăng món hàng.** Nhập tên, ảnh, tình trạng, mô tả và cách giao nhận. Đồng thời đặt giá khởi điểm, bước giá, cọc và giờ bắt đầu/kết thúc.
2. **Quản trị viên xét duyệt.** Chỉ phiên đã duyệt mới được đưa ra cho mọi người tham gia. Nếu bị từ chối, người bán xem được lý do.
3. **Người mua chuẩn bị.** Tài khoản cần được xác minh. Người mua nạp ví, đọc quy chế và chọn đồng ý trước khi giữ cọc. Có thể đăng ký cọc trước giờ mở phiên.
4. **Mọi người trả giá.** Chỉ nhận giá trong thời gian phiên diễn ra. Mỗi lần trả giá phải phù hợp với giá hiện tại và bước giá đã công bố.
5. **Máy chủ chốt kết quả.** Khi hết giờ, hệ thống xác định người thắng, công bố kết quả và hoàn cọc cho những người còn lại. Không có lượt hợp lệ thì không có người thắng và không tạo đơn.
6. **Người thắng trả tiền.** Có 24 giờ để thanh toán. Cọc được khấu trừ; phần còn lại lấy từ ví. Người bán nhận số tiền bán trong ví.

## Những quy tắc người tham gia cần biết

| Quy tắc                      | Cách hiểu                                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Trả giá lên thủ công         | Người mua nhập và xác nhận đúng số tiền muốn trả. Website không tự tăng giá thay người mua.                      |
| Giá hợp lệ                   | Giá khởi điểm cộng một số nguyên lần bước giá. Sau lượt đầu, mức mới phải cao hơn giá hiện tại ít nhất một bước. |
| Kết thúc đúng giờ            | Website không tự gia hạn khi có người trả giá ở giây cuối.                                                       |
| Hai người cùng trả một giá   | Máy chủ chỉ nhận lượt còn hợp lệ được ghi trước; người còn lại nhận thông báo cần xem lại giá.                   |
| Thời gian quyết định         | Dùng giờ và thứ tự ghi nhận tại máy chủ, không dùng thời điểm bấm trên từng điện thoại hoặc máy tính.            |
| Sửa phiên                    | Khi đã có người đặt cọc, cấu hình phiên được khóa. Sửa phiên chưa có cọc sẽ đưa phiên về chờ duyệt lại.          |
| Hủy phiên                    | Chỉ cho hủy khi chưa có lượt trả giá và chưa kết thúc; các khoản cọc đang giữ được hoàn lại.                     |
| Người thắng không thanh toán | Đơn quá hạn; cọc chuyển cho người bán theo quy chế đồ án. Hệ thống không tự chọn người về nhì.                   |

Khi người mua giữ cọc mới, hệ thống lưu phiên bản quy chế và thời điểm đồng ý. Các khoản cọc cũ chưa có dữ liệu này vẫn để trống, không tự tạo bằng chứng đồng ý.

## Tiền trong ví đi đâu?

Ví có hai phần: **tiền khả dụng** là tiền còn dùng được; **tiền đang giữ** là tiền dành làm cọc.

| Tình huống                    | Kết quả                                                      |
| ----------------------------- | ------------------------------------------------------------ |
| Nạp 1.000.000đ                | Tiền khả dụng tăng 1.000.000đ.                               |
| Đăng ký phiên có cọc 100.000đ | Tiền khả dụng còn 900.000đ; tiền đang giữ là 100.000đ.       |
| Không thắng                   | 100.000đ được chuyển từ tiền đang giữ trở lại tiền khả dụng. |
| Thắng và thanh toán           | Cọc được dùng trả đơn, phần còn lại trừ từ tiền khả dụng.    |
| Thắng nhưng quá hạn           | Cọc được chuyển cho người bán, đơn ghi quá hạn.              |

Hoàn cọc ở đây là hoàn về ví nội bộ. Hệ thống chưa có chức năng rút tiền hoặc hoàn tiền về ngân hàng. Người mua có thể mở lịch sử ví để xem từng thay đổi; quản trị viên xem số liệu cọc và đơn trong báo cáo.

## Vì sao giá thay đổi ngay trên màn hình?

Giao diện kết nối với máy chủ bằng Socket.IO. Sau khi một giá được chấp nhận và lưu thành công, máy chủ gửi tín hiệu cho những người đang xem phiên. Giao diện đọc lại giá và lịch sử mới nhất để hiển thị.

Nếu mất kết nối, giao diện báo trạng thái và tự đồng bộ lại khi có mạng. Đồng hồ đếm ngược hỗ trợ người xem; nó không quyết định một giá có hợp lệ hay không. Nếu mất phản hồi lúc gửi, thử lại cùng yêu cầu sẽ không tạo thêm một lượt trả giá giống hệt.

## Những màn hình đã có

- **Khám phá:** tìm sản phẩm, lọc theo danh mục/trạng thái và sắp xếp.
- **Chi tiết sản phẩm:** ảnh, mô tả, thông số, quy chế, đồng hồ, giá, lịch sử, kết quả và sản phẩm liên quan.
- **Hồ sơ:** tài khoản, ví/cọc, phiên đã tham gia, phiên đã bán, đơn hàng, lịch sử trả giá và danh sách đã lưu.
- **Quản trị:** duyệt/xác minh, kết quả đấu giá, thống kê dòng tiền, xuất CSV và đối chiếu nạp online.
- **Thông báo:** xem lại thay đổi quan trọng và đánh dấu đã đọc. Thông báo thao tác được hiển thị phía trên cửa sổ xác nhận.

## Phạm vi và những phần còn mở rộng

Đã có đăng nhập, đấu giá trực tiếp, ví/cọc, thanh toán đơn bằng ví, quản trị và tích hợp mã nguồn VNPAY Sandbox. Tuy nhiên, chưa chạy giao dịch trọn luồng với VNPAY vì chưa có tài khoản thử nghiệm và địa chỉ máy chủ công khai để nhận thông báo từ cổng.

Chưa có tải file ảnh lên máy chủ, vận chuyển tự động, rút tiền, tranh chấp, đăng nhập Google hoặc định danh điện tử. Một số bảng được giữ để mở rộng về sau; tài liệu DB ghi rõ bảng nào đang dùng và bảng nào dự phòng.

## Cơ sở lựa chọn cách đấu giá

Không có một bộ quy tắc giống nhau cho mọi sàn. [eBay](https://www.ebay.com/help/buying/auctions-bidding/bidding-works?id=4014) hỗ trợ tự trả giá trong giới hạn tối đa; [Sotheby’s](https://sothebyshelp.freshdesk.com/en/support/solutions/articles/44002518078-guide-for-buyers-global) có quy tắc riêng cho các phiên trực tuyến, trong đó có gia hạn cuối phiên. Website đồ án chọn cách trả thủ công và đóng đúng giờ, rồi công bố rõ cho người mua.

Các cách như đặt giá xuống, bỏ giá kín hoặc thanh toán theo giá cao thứ hai là mô hình khác, không phải phần còn thiếu của thuật toán hiện tại. Tham khảo [tài liệu nền tảng Nobel Kinh tế 2020](https://www.nobelprize.org/uploads/2020/09/advanced-economicsciencesprize2020.pdf).

Nếu chuyển thành hệ thống đấu giá tài sản theo quy trình pháp lý, cần đặc tả riêng tư cách tổ chức, loại tài sản, hồ sơ, định danh, tiền đặt trước và biên bản. Đây chưa phải phần đã hoàn thành của đồ án. Văn bản tham khảo: [Nghị định 172/2024/NĐ-CP trên Cổng Chính phủ](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-172-2024-nd-cp-43688/53926.htm).

**Đọc tiếp:** [Cách chạy và phát triển](./02-PHAT-TRIEN.md), [API](./03-API.md), [ERD và chi tiết bảng](./04-CO-SO-DU-LIEU.md).
