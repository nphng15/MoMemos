# Thiết kế FE theo tín hiệu MoMo

Để đưa FE hiện tại gần tinh thần MoMo, nên giữ hệ token và cấu trúc React sẵn có rồi tinh chỉnh màu hành động, phân cấp nội dung và cách dùng kiểu chữ; không cần dựng lại design system. Ghi chú xác nhận được hướng dẫn thương hiệu công khai trên một brandbook, nhưng chưa xác thực độc lập nguồn quản trị của tài liệu đó. Các trang MoMo và cửa hàng ứng dụng cho thấy sản phẩm tài chính đa dịch vụ cùng nhiều lối vào giao dịch; chúng không đủ để xác nhận chính xác giao diện đang chạy.

## 1. Brandbook có hướng dẫn nhận diện, chưa xác minh là design system chính thức

Một trang mang tên “MoMo Partners Brandbook” công khai hướng dẫn về logo, màu sắc, phông chữ và biểu tượng. Ghi chú truy cập ngày 03/12/2026; chưa xác minh được quan hệ giữa tên miền brandbook và M_Service. Vì vậy, nên gọi đây là nguồn hướng dẫn nhận diện tham khảo, không khẳng định MoMo có design system sản phẩm công khai đã được xác thực. ([Brandbook](https://momopartners.m-n.associates/))

Tài liệu mô tả logo MoMo trong hình vuông bo góc và yêu cầu không tự ý chỉnh sửa. Tài liệu cũng nêu sắc hồng chủ đạo, MoMo Trust Sans, MoMo Trust Display, MoMo Signature và thư viện biểu tượng 2D/3D. Các trang được ghi nhận truy cập ngày 03/12/2026. Ghi chú không xác minh được mã màu chính xác, quyền nhúng font hay quy chuẩn component, trạng thái, khoảng cách và accessibility. ([Logo](https://momopartners.m-n.associates/logo/logo-chinh/), [Bảng màu](https://momopartners.m-n.associates/mau-sac/bang-mau-momo/), [Phông chữ](https://momopartners.m-n.associates/phong-chu/phong-chu-momo/), [Biểu tượng](https://momopartners.m-n.associates/bieu-tuong/))

## 2. Nguồn MoMo công khai cho thấy sản phẩm đa dịch vụ, không xác nhận UI live

Trang MoMo và listing Google Play/App Store định vị sản phẩm là trợ thủ tài chính, với chuyển tiền, thanh toán, quản lý chi tiêu và các dịch vụ tài chính khác. Ghi chú truy cập các nguồn này ngày 03/12/2026. Đây là bằng chứng về định vị và phạm vi dịch vụ; ảnh marketing hoặc nội dung cửa hàng không chứng minh toàn bộ giao diện hiện hành. ([MoMo](https://www.momo.vn/), [Google Play](https://play.google.com/store/apps/details?id=com.mservice.momotransfer&hl=vi), [App Store](https://apps.apple.com/vn/app/918751511))

Các hướng dẫn công khai nêu nhiều lối vào tác vụ: tìm kiếm dịch vụ từ trang chủ, chuyển tiền qua số điện thoại, tài khoản ngân hàng, QR hoặc yêu cầu chuyển tiền, và mở “Nhận tiền” để hiện QR. Trang chuyển tiền còn mô tả lời nhắn, emoji, theme và sticker. Những chi tiết này cho thấy MoMo kết hợp khám phá dịch vụ với lối tắt giao dịch; chúng không xác nhận thứ tự tab, bố cục chính xác hay phiên bản giao diện hiện tại. Ghi chú khảo sát web công khai ngày 03/12/2026. ([Hướng dẫn chuyển tiền ngân hàng](https://www.momo.vn/huong-dan/huong-dan-chuyen-tien-den-ngan-hang-noi-dia-bang-vi-momo), [QR nhận tiền](https://www.momo.vn/qr-da-nang), [Chuyển tiền MoMo](https://www.momo.vn/chuyen-tien), [Vé xe](https://www.momo.vn/ve-xe))

## 3. React FE nên tinh chỉnh token và CTA, không sao chép độ rộng super-app

FE đã có bảng màu ngữ nghĩa sáng/tối, thang chữ, font, bán kính bo góc và khoảng cách trong `FE/tailwind.config.js`. Các component chính đã dùng một phần token, nhưng vẫn có nhiều giá trị tùy biến cho cỡ chữ, bán kính và kích thước. Đây là cấu hình của dự án; ghi chú không tìm thấy bằng chứng cho thấy các giá trị đó đến từ MoMo. ([`FE/tailwind.config.js`](../FE/tailwind.config.js), [`PhoneFrame.tsx`](../FE/src/components/PhoneFrame.tsx), [`MicButton.tsx`](../FE/src/components/MicButton.tsx))

Giữ hồng/tím làm điểm nhấn thương hiệu và nút thao tác chính; dành xanh lá chủ yếu cho trạng thái thành công. Hiện `ConfirmationCard` dùng xanh cho nút xác nhận, trong khi token màu chính là `#850051` và màu chứa chính là `#B0006D`. Đây là hướng điều chỉnh để tạo liên kết thị giác nhất quán hơn, không phải mã màu MoMo đã xác minh. Kiểm tra tương phản trước khi đổi màu. ([`tailwind.config.js`](../FE/tailwind.config.js), [`ConfirmationCard.tsx`](../FE/src/components/ConfirmationCard.tsx))

Giữ luồng tập trung của sản phẩm: nhập yêu cầu bằng giọng nói, xem nội dung hệ thống hiểu, rồi xác nhận giao dịch. `MicButton` đã có kích thước 128px và trạng thái rõ; `QuickTextInput` tạo đường dùng thay cho giọng nói; `ConfirmationCard` cho xem người nhận, số tiền và trạng thái. Chuẩn hoá các cỡ chữ, khoảng cách và bán kính lặp lại bằng token hiện có. Giữ nhãn văn bản bên cạnh biểu tượng, vùng chạm rộng, chữ dễ phóng to và xác nhận rõ trước giao dịch khó đảo ngược. Đây là khuyến nghị UX cho FE, chưa phải kết quả kiểm thử với người lớn tuổi.

## 4. Giới hạn cần giữ rõ trước khi tuyên bố “giống MoMo”

Chưa có nguồn đáng tin cậy trong ghi chú xác nhận design system sản phẩm MoMo, mã màu app, font đang dùng, lưới, khoảng cách, component hay tiêu chuẩn accessibility. Chưa đăng nhập ứng dụng để kiểm tra màn hình live và chưa đối chiếu khác biệt Android/iOS. Ngày 03/12/2026 là ngày truy cập nguồn được ghi trong ghi chú, không phải ngày phát hành giao diện.

Hướng triển khai an toàn là mô phỏng các tín hiệu có căn cứ—sắc hồng, tác vụ tài chính rõ ràng và lối tắt—nhưng giữ bản sắc riêng của trợ lý giọng nói. Trước khi tuyên bố tương thích thương hiệu, cần xác minh nguồn brandbook, quyền dùng logo/font/ảnh và kiểm thử khả năng đọc, vùng chạm, tương phản với người dùng mục tiêu.
