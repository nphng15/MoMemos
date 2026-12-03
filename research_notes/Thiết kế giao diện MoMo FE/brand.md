# Ngôn ngữ thương hiệu MoMo cho giao diện FE

## Có brand guideline chính thức và hướng dẫn nhận diện nào?

### Takeaway
Có một “MoMo Partners Brandbook” công khai trên tên miền momopartners.m-n.associates, với các mục logo, màu, typography, biểu tượng và nhân vật. Nội dung cụ thể hữu ích, nhưng chưa xác minh được liên kết chủ sở hữu tên miền hay xác nhận độc lập đây là tài liệu do M_Service xuất bản; không nên gọi đây là design system sản phẩm chính thức đã được xác thực.

### Cited Findings
- Trang chủ tự giới thiệu là “MoMo Partners Brandbook | One guidebook for everyone” và có tài nguyên logo, màu sắc, phông chữ, biểu tượng. Truy cập 2026-12-03. [Brandbook](https://momopartners.m-n.associates/)
- Logo chính ghép “Mo” + “Mo” cân xứng trong hình vuông bo góc; trang hướng dẫn yêu cầu không tùy ý chỉnh sửa. [Logo chính](https://momopartners.m-n.associates/logo/logo-chinh/), [các phiên bản logo](https://momopartners.m-n.associates/logo/cac-phien-ban-logo/) (truy cập 2026-12-03).
- Bảng màu MoMo 2.0 mô tả sắc hồng làm chủ đạo, phối màu phụ; trang tổng quan nói cảm hứng từ màu tiền giấy và các tông in chồng lớp. [Bảng màu](https://momopartners.m-n.associates/mau-sac/bang-mau-momo/), [Màu sắc](https://momopartners.m-n.associates/mau-sac/) (truy cập 2026-12-03).
- Brandbook liệt kê MoMo Trust Sans, MoMo Trust Display (sans-serif) và MoMo Signature (chữ viết tay); Trust Sans dùng cho nội dung giải thích/đoạn dài. [Phông chữ MoMo](https://momopartners.m-n.associates/phong-chu/phong-chu-momo/), [MoMo Font Family](https://momopartners.m-n.associates/en/typography/momo-family/), [Typography](https://momopartners.m-n.associates/en/typography/) (truy cập 2026-12-03).
- Hướng dẫn biểu tượng mô tả icon 2D dùng nhiều tông hồng và có thư viện biểu tượng 3D. [Biểu tượng](https://momopartners.m-n.associates/bieu-tuong/) (truy cập 2026-12-03).

### Inferences
- Có thể dùng hồng MoMo làm điểm nhấn nhận diện, nhưng cần xác minh mã màu và kiểm tra tương phản/accessibility; kết quả truy cập không đưa ra mã HEX/RGB đáng tin cậy.
- Tên font trong brandbook không chứng minh quyền nhúng/phân phối. Cần kiểm tra giấy phép và lấy asset từ nguồn được phép.
- Hướng dẫn nhận diện truyền thông/đối tác không tự động là quy chuẩn UI component, design tokens hay UX của app.

### Gaps
- Chưa xác minh nguồn gốc quản trị hoặc tuyên bố chính thức trên momo.vn/M_Service cho tên miền Brandbook.
- Chưa có mã màu chính xác hoặc tài liệu công khai đáng tin cậy về token, lưới icon, component, trạng thái và accessibility.

## Ứng dụng MoMo đang công khai như thế nào?

### Takeaway
Website MoMo và các cửa hàng ứng dụng định vị sản phẩm là ứng dụng/trợ thủ tài chính với nhiều dịch vụ. Ảnh marketing/store là tham khảo chính thức cho định vị và hình ảnh, nhưng không chứng minh mọi ảnh là giao diện live hoặc mọi trạng thái trong app.

### Cited Findings
- Trang chủ momo.vn gọi MoMo là ứng dụng tài chính, trình bày tiện ích thanh toán, hóa đơn và dịch vụ số cùng hình minh họa. [MoMo – trang chủ](https://www.momo.vn/) (truy cập 2026-12-03).
- Listing Google Play tên “MoMo-Trợ Thủ Tài Chính với AI”, package com.mservice.momotransfer; mô tả các dịch vụ thanh toán/tài chính. [Google Play](https://play.google.com/store/apps/details?id=com.mservice.momotransfer&hl=vi) (truy cập 2026-12-03).
- App Store Việt Nam có listing ID 918751511, tên “MoMo-Trợ Thủ Tài Chính với AI”. [Apple App Store](https://apps.apple.com/vn/app/918751511) (truy cập 2026-12-03).
- Trang chuyển tiền nói giao diện được thiết kế để đơn giản hóa thao tác; nêu tùy chọn lời nhắn, emoji, theme và sticker. [Chuyển tiền MoMo](https://www.momo.vn/chuyen-tien) (truy cập 2026-12-03).
- Website có hình minh họa tính năng quản lý chi tiêu. [Quản lý chi tiêu](https://www.momo.vn/quan-ly-chi-tieu) (truy cập 2026-12-03).

### Inferences
- Dùng ảnh store/web như tài liệu marketing, không coi đó là bằng chứng đầy đủ cho UI hiện hành.
- Vì MoMo công khai nhiều dịch vụ, trợ lý cho người lớn tuổi nên ưu tiên một tác vụ chính, hướng dẫn rõ thay vì sao chép mật độ tiện ích của super-app. Đây là khuyến nghị cho bối cảnh mới, không phải quy tắc MoMo.
- Ngôn ngữ “trợ thủ” và minh họa nhân vật gợi ý sắc thái thân thiện; không đủ căn cứ suy ra persona/hành vi hội thoại cụ thể.

### Gaps
- Không xác minh được ngày chụp/cập nhật cụ thể của ảnh store; 2026-12-03 là ngày truy cập, không phải ngày phát hành giao diện.
- Không truy cập app đã đăng nhập để xác thực màn hình live, cỡ chữ, màu trạng thái hay luồng thực tế.
- Chưa có kiểm thử về mức phù hợp của app hiện tại với người cao tuổi.

## Áp dụng cho trợ lý ví thân thiện với người lớn tuổi

### Takeaway
Có thể tham khảo các tín hiệu nhận diện đã ghi trong Brandbook, nhưng thiết kế senior-friendly cần dựa thêm vào tiêu chuẩn dễ đọc và kiểm thử người dùng. Không tìm thấy guideline MoMo công khai dành riêng cho người cao tuổi.

### Cited Findings
- Brandbook yêu cầu giữ nguyên logo và mô tả sắc hồng chủ đạo; provenance còn giới hạn như nêu trên. [Logo](https://momopartners.m-n.associates/logo/logo-chinh/), [Bảng màu](https://momopartners.m-n.associates/mau-sac/bang-mau-momo/) (truy cập 2026-12-03).
- Trang typography mô tả font Trust sans-serif và Signature chữ viết tay, không hướng dẫn riêng cho người cao tuổi. [Typography](https://momopartners.m-n.associates/en/typography/) (truy cập 2026-12-03).
- Listing ứng dụng xác định tên/định vị hiện tại, không phải hướng dẫn thiết kế senior-friendly. [Google Play](https://play.google.com/store/apps/details?id=com.mservice.momotransfer&hl=vi), [App Store](https://apps.apple.com/vn/app/918751511), [momo.vn](https://www.momo.vn/) (truy cập 2026-12-03).

### Inferences
- Dùng hồng như điểm nhấn; giữ tương phản chữ/nền cao và không dựa riêng vào màu để thể hiện trạng thái.
- Cỡ chữ lớn, nút rộng, câu ngắn, từng bước một, xác nhận trước giao dịch khó đảo ngược, và có đường quay lại/hỗ trợ là các khuyến nghị UX cần kiểm thử—không phải quy tắc MoMo.
- Nếu là sản phẩm riêng, tránh gây hiểu nhầm là ứng dụng chính thức MoMo; nếu tái hiện MoMo, dùng asset có quyền sử dụng.

### Gaps
- Chưa tìm thấy quy định công khai của MoMo về cỡ chữ tối thiểu, độ tương phản, giọng điệu trợ lý hoặc xác nhận giao dịch dành cho người cao tuổi.
- Cần xác nhận quyền sử dụng logo, font, icon và hình ảnh cho prototype/sản phẩm.

