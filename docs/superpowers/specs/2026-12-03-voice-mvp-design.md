# MoMo Trợ Lý Tối Giản — Voice MVP (phạm vi A)

## Mục đích
Người lớn tuổi / khiếm thị dùng được toàn bộ luồng giao dịch chỉ bằng giọng nói, demo trên laptop GL552VX (i7-6700HQ, chỉ dùng CPU). Nguồn: One-Pager trong `docs/`.

## Mục tiêu
- Nói 1 câu → app hiểu → hiện thẻ xác nhận + đọc lại → nói "đúng rồi" / "huỷ" → xong.
- 4 hành động: chuyển tiền (danh bạ mẫu), đóng tiền điện, đóng tiền nước, nạp điện thoại.
- Khi thiếu thông tin (thiếu số tiền / người nhận): app hỏi lại bằng giọng, người dùng nói tiếp bằng giọng.
- ASR chạy trên BE bằng model nhẹ, offline, CPU.
- NLU bằng Gemini, fallback sang regex parser khi Gemini lỗi/timeout/mất mạng.

## Không làm (backlog)
- B: lệnh điều hướng (xem số dư, đọc lại, tắt giọng đọc, lịch sử, quay về).
- C: chế độ rảnh tay (tự bật mic lại sau mỗi lần đọc).
- Thanh toán thật, đăng nhập, DB thật, deploy production.

## Anti-goals
- Giao dịch được thực hiện khi chưa có xác nhận rõ ràng.
- Demo phụ thuộc hoàn toàn vào mạng: mất Gemini vẫn phải chạy được.
- Độ trễ nói → thẻ xác nhận > ~3 giây trên laptop demo.

## Approaches đã cân nhắc (ASR)
1. **sherpa-onnx Zipformer vi 30M int8** (chọn): <1s/câu trên CPU, ~70MB, offline.
2. faster-whisper + PhoWhisper-small: chính xác hơn nhưng ~2–3s/câu → fallback nếu (1) không đạt chất lượng.
3. Chỉ Web Speech API: phụ thuộc Chrome + cloud Google, không đúng yêu cầu ASR trên BE → giữ làm fallback ở FE.

## Kiến trúc
- `BE/` — Python 3.12, FastAPI, uv.
  - `POST /api/asr` — audio (webm/opus hoặc wav) → ffmpeg 16kHz mono → sherpa-onnx → `{text, duration_ms}`.
  - `POST /api/intent` — `{text, stage, pending}` → Gemini (JSON) → intent chuẩn; timeout ~4s → fallback regex (port từ `FE/src/utils/commandParser.ts`); trả `source: "gemini"|"rules"`.
  - `GET /api/health`, `GET /api/mock-data` (danh bạ, hoá đơn — BE là nguồn sự thật).
  - `GEMINI_API_KEY` trong `BE/.env` (gitignored).
- `FE/` — giữ UI hiện tại.
  - Hook thu âm `MediaRecorder` → `/api/asr` → `/api/intent` → map sang `ParsedIntent`.
  - BE không lên: dùng Web Speech API + parser cục bộ như hiện tại.
  - Màn xác nhận: câu nói đi qua cùng pipeline; `confirm`/`cancel` thực hiện/huỷ.
  - Vite proxy `/api` → `localhost:8000`.

## Kiểm thử
- BE: pytest cho fallback rules, mapping intent, `/api/asr` với wav mẫu, `/api/intent` với Gemini mock + 1 test gọi thật.
- E2E: Playwright + fake mic (`--use-file-for-fake-audio-capture`): nói → xác nhận → thành công.
- Đo độ trễ ASR trên máy dev, ghi README.

## Để builder quyết
Prompt Gemini chi tiết, cấu trúc module BE, cách hiển thị trạng thái "đang xử lý".