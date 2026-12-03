# Thiết kế giao diện MoMo FE

## Cấu trúc màn hình, điều hướng và lối tắt giao dịch

### Takeaway
Nguồn MoMo mô tả trang chủ là điểm truy cập dịch vụ có tìm kiếm và các mục dịch vụ chọn trực tiếp; chuyển tiền hỗ trợ nhiều luồng (số điện thoại, tài khoản/thẻ ngân hàng, QR và yêu cầu chuyển tiền). Đây là cơ sở cho prototype ưu tiên tác vụ, nhưng chưa đủ xác nhận chính xác thanh điều hướng hiện hành.

### Cited Findings
- Hướng dẫn chính thức cho biết có thể mở dịch vụ từ màn hình chính hoặc tìm bằng ô tìm kiếm; Vé xe có thể mở qua “Du lịch - Đi lại” hoặc tìm “Xe khách”. [Ví Trả Sau](https://www.momo.vn/vi-tra-sau); [Vé xe](https://www.momo.vn/ve-xe)
- MoMo liệt kê sáu cách chuyển tiền: số điện thoại, tài khoản/thẻ ngân hàng, yêu cầu chuyển tiền, chia tiền nhóm, QR và link yêu cầu. Trang chuyển tiền còn mô tả chuyển tiền trong chat ở tab “Bạn Bè”, nhắc trả tiền và tin nhắn giao dịch. [Hướng dẫn chuyển tiền ngân hàng](https://www.momo.vn/huong-dan/huong-dan-chuyen-tien-den-ngan-hang-noi-dia-bang-vi-momo); [Chuyển tiền MoMo](https://www.momo.vn/chuyen-tien)
- Có thể mở “Nhận tiền” từ màn hình chính để hiển thị QR nhận tiền. [QR Nhận Tiền Đa Năng](https://www.momo.vn/qr-da-nang)
- Trang tải chính thức liên kết tới listing Google Play với tên “MoMo-Trợ Thủ Tài Chính với AI”, nhà phát triển M_SERVICE JSC; listing được lập chỉ mục ghi chú cập nhật ngày 8/10/2025. [MoMo download / Google Play](https://www.momo.vn/download)
- App Store listing tồn tại với cùng tên sản phẩm; metadata theo storefront ngoài Việt Nam liệt kê tiếng Việt và tiếng Anh. [App Store](https://apps.apple.com/cn/app/momo-tr%E1%BB%A3-th%E1%BB%A7-t%C3%A0i-ch%C3%ADnh-v%E1%BB%9Bi-ai/id918751511)

### Inferences
- Prototype nên để tìm kiếm dễ thấy và ưu tiên các tác vụ nhanh như chuyển tiền, nhận tiền/QR, quét mã, nạp điện thoại hoặc thanh toán hóa đơn. Đây là khuyến nghị từ các luồng được MoMo hướng dẫn, không phải bố cục pixel đã xác minh.
- Với danh mục rộng, chia nhóm dịch vụ và dùng “Xem thêm” thay vì đặt mọi dịch vụ lên đầu trang. Có thể mô phỏng khu vực “Bạn Bè” nếu prototype cần chuyển tiền trong chat; chưa xác nhận tên tab vẫn còn ở bản app hiện tại.
- Dùng lối vào riêng cho giao dịch thường dùng để giảm số bước, đồng thời giữ tìm kiếm làm lối vào cho dịch vụ ít thường xuyên hơn.

### Gaps
- Chưa xác minh được số lượng, nhãn, thứ tự tab điều hướng hiện hành hoặc khác biệt Android/iOS.
- Không tải/đối chiếu được ảnh chụp màn hình trong cửa hàng ứng dụng. Hướng dẫn web có thể thuộc phiên bản cũ hơn app.

## Màu sắc, mật độ, nhãn biểu tượng và giọng điệu/khả năng tiếp cận

### Takeaway
Nguồn công khai xác nhận định vị thương hiệu và cách gọi tác vụ bằng tiếng Việt, nhưng chưa đủ để xác định màu, kích thước, mật độ hoặc khả năng screen reader của app hiện hành. Prototype có thể dùng hồng MoMo có kiểm soát, nền sáng, phân nhóm rõ và icon đi cùng nhãn; đây là khuyến nghị chứ không phải kiểm kê đã xác minh.

### Cited Findings
- MoMo tự định vị là “Trợ thủ Tài chính với AI”, phục vụ chuyển/nhận tiền, thanh toán, quản lý chi tiêu, tín dụng và đầu tư. [MoMo](https://www.momo.vn); [Trung tâm trợ giúp](https://www.momo.vn/hoi-dap)
- Hướng dẫn MoMo sử dụng các nhãn tác vụ cụ thể như “Ví của tôi”, “Tôi”, “Trung tâm bảo mật”, “Tìm kiếm”, “Xem thêm dịch vụ”, “Nhận tiền” và “Du lịch - Đi lại”. Đây là bằng chứng về từ ngữ trong hướng dẫn, không chứng minh các nhãn cùng xuất hiện trên một màn hình hiện nay. [Xác thực tài khoản](https://www.momo.vn/hoi-dap/cach-xac-thuc-tai-khoan); [QR Nhận tiền](https://www.momo.vn/qr-da-nang); [Vé xe](https://www.momo.vn/ve-xe)
- Tính năng chuyển tiền có lời nhắn mẫu, emoji, theme và sticker; chat có thông báo nhận tiền/lời cảm ơn. [Chuyển tiền MoMo](https://www.momo.vn/chuyen-tien)
- Kênh YouTube MoMo Official là kênh chính thức, nhưng kết quả tìm kiếm không cung cấp walkthrough đủ rõ để xác minh UI mới. [MoMo Official YouTube](https://www.youtube.com/channel/UCKHHW-qL2JoZqcSNm1jPlqw)
- Video Macquarie nói về chiến lược mở rộng tiếp cận tài chính của MoMo, không xác nhận hỗ trợ VoiceOver/TalkBack hay khả năng truy cập UI. [Macquarie Group: Accessibility Through Technology](https://www.youtube.com/watch?v=LtWimLP3rk0)

### Inferences
- Dùng hồng làm điểm nhấn cho CTA/thương hiệu, không tô mọi thẻ; nền trung tính và khoảng trắng giúp giao diện bớt dày.
- Mỗi icon chức năng nên có nhãn tiếng Việt ngắn; tránh truyền đạt ý nghĩa chỉ bằng icon hoặc màu. Ưu tiên nhãn hành động như “Chuyển tiền”, “Quét mã”.
- Phân tầng nội dung: lối tắt thiết yếu trước, dịch vụ theo nhóm tiếp theo, ưu đãi sau; cung cấp tìm kiếm và “Xem thêm”.
- Giữ giọng thân thiện ở phần xã hội, nhưng xác nhận giao dịch, số tiền và nguồn tiền cần ngắn, trung tính, rõ ràng.
- Để prototype dễ tiếp cận, dùng tương phản tốt, vùng chạm rộng, thứ tự focus hợp lý, accessible name cho tác vụ, hỗ trợ phóng to chữ và không phụ thuộc riêng vào màu. Đây là khuyến nghị thiết kế; chưa xác minh mức hỗ trợ của app thật.

### Gaps
- Chưa xác minh mã màu, font, lưới/khoảng cách, mật độ, hoặc khác biệt giữa Android/iOS; ảnh cửa hàng không được trích xuất trong lần khảo sát.
- Chưa tìm thấy tài liệu chính thức về VoiceOver/TalkBack, nhãn accessibility, chữ động, tương phản hoặc giảm chuyển động.
- Storefront và phiên bản có thể khác nhau theo khu vực/thời điểm. Không xem ảnh hoặc nhãn cũ là chuẩn UI tuyệt đối.

**Bối cảnh truy cập:** khảo sát nguồn web công khai ngày 2026-12-03, ưu tiên MoMo và storefront chính thức. “Cited Findings” ghi nội dung nguồn; “Inferences” là đề xuất cho prototype.

