# Backlog

- **B — Lệnh điều hướng bằng giọng:** xem số dư, đọc lại, tắt/bật giọng đọc, lịch sử giao dịch, quay về.
- **C — Chế độ rảnh tay:** tự bật mic lại sau mỗi lần app đọc xong, không cần chạm màn hình.
- ASR fallback: faster-whisper + PhoWhisper-small nếu Zipformer không đủ chính xác.

## Sau Voice MVP (A) — việc còn lại, không chặn demo
- Câu xác nhận tự nhiên chưa được nhận: "ừ chuyển", "đồng ý chuyển", "phải rồi", "chuẩn rồi", "dạ", "có" → hiện bị hỏi lại (an toàn).
- Từ huỷ ngắn "mai", "đổi", "nhầm" có thể khớp nhầm ("đôi", "nhắm", contact tên "Mai").
- "đúng rồi à" (câu hỏi) vẫn được coi là xác nhận vì "à" là từ đệm.
- Câu hoãn "vâng để chiều", "ok tuần sau" trả unknown thay vì cancel.
- Parser gõ tay: chữ số trần trong câu ("lúc 5 giờ" → 5.000), "2 triệu 500 nghìn" → 2.000.000, "1.500 triệu" → 1,5 tỷ, "1 trăm nghìn" trộn số-chữ.
- FE parser offline không đọc được "năm mươi" (chỉ dùng khi BE tắt).
- Giới hạn dung lượng upload `/api/asr`; chưa thử Safari (mp4).