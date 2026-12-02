# MoMo Trợ Lý Tối Giản — Frontend (React + TypeScript)

Giao diện 1 cửa ngõ chữ to, độ tương phản cao dành cho người lớn tuổi và người khuyết tật (MoMo Tech Contest 2026).

## Tính năng đã hoàn thành (01/12/2026)

- **Khung điện thoại tối giản & Tương phản cao (`PhoneFrame`)**:
  - Chữ lớn, nút bấm tối thiểu 56px–76px, màu MoMo kết hợp tương phản cao dễ đọc.
  - Hiển thị số dư ví mô phỏng (có nút Ẩn/Hiện) và nút bật/tắt giọng đọc AI (`Tự đọc`).
- **Cách 1 — Ra lệnh bằng giọng nói (`MicButton` + `useSpeechAssistant`)**:
  - Nút Micro trung tâm cỡ lớn hỗ trợ chạm hoặc bấm giữ, tích hợp Web Speech API (`vi-VN`) và hiển thị câu nói theo thời gian thực.
  - Tự động hiển thị 4 câu nói mẫu khi trình duyệt không hỗ trợ Micro.
- **Cách 2 — Chạm nhanh & Gõ ngắn (`QuickSuggestions`, `QuickTextInput`)**:
  - 3 nút gợi ý mẫu: *Chuyển tiền cho con*, *Đóng tiền điện*, *Nạp điện thoại*.
  - Ô gõ ngắn tự nhiên kèm gợi ý chọn nhanh người nhận / số tiền khi câu lệnh còn thiếu thông tin.
- **Cách 3 — Thẻ xác nhận 1 chạm chữ to gấp đôi (`ConfirmationCard`) & Hoàn tất (`SuccessView`)**:
  - Tự động đọc lại chi tiết giao dịch bằng giọng AI (`speechSynthesis` tiếng Việt).
  - Hỗ trợ bấm nút xanh lớn **ĐÚNG RỒI, XÁC NHẬN** hoặc nói `"Đúng rồi"` để xác nhận.
  - Bộ phân tích câu lệnh tiếng Việt tự nhiên (`commandParser.ts`) nhận diện cách gọi thân mật (*con trai Kiên*, *thằng Út*, *bà xã*, *tiền điện*, *nạp điện thoại*).

## Chạy dự án

```bash
npm install
npm run dev
```
