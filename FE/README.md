# MoMo Trợ Lý Tối Giản — Frontend (React + TypeScript)

Giao diện một cửa, chữ to, tương phản cao cho người lớn tuổi và người khuyết tật (MoMo Tech Contest 2026).

## Tính năng

- **Nói** (`MicButton`): bấm Micro, nói, bấm lần nữa để dừng (tự dừng sau 8 s). Khi BE sẵn sàng, FE ghi âm bằng `MediaRecorder`, gửi `/api/asr` rồi `/api/intent`.
- **Chạm nhanh / gõ ngắn** (`QuickSuggestions`, `QuickTextInput`): 3 việc quen thuộc; gợi ý chọn người nhận hoặc số tiền khi câu còn thiếu.
- **Xác nhận** (`ConfirmationCard`): đọc lại giao dịch bằng `speechSynthesis`; bấm nút xanh hoặc nói "Đúng rồi" để chuyển, nói "Huỷ" để làm lại.

## Chạy cùng BE

Cài BE một lần theo `BE/README.md`, rồi từ gốc repo:

```bash
scripts/dev.sh        # BE :8000 + FE :5173
```

Chỉ chạy FE:

```bash
cd FE
npm ci
npm run dev
```

Vite chuyển `/api/*` sang `http://127.0.0.1:8000`.

## Khi không có BE

Lúc mở trang, FE gọi `/api/health`:

- `asr_ready: true` → ghi âm và nhận giọng nói trên máy chủ.
- BE tắt, chưa tải model hoặc thiếu `ffmpeg` → dùng Web Speech API (`vi-VN`) của trình duyệt. Trình duyệt không hỗ trợ thì hiện các câu nói mẫu để bấm.
- `/api/intent` lỗi hoặc quá 8 s → dùng bộ phân tích cục bộ `utils/commandParser.ts`.
- Khi đang dùng Web Speech, mỗi lần bấm micro FE hỏi lại `/api/health` (≤ 1,5 s); BE đã sẵn sàng thì chuyển sang ASR máy chủ.
- `/api/asr` lỗi giữa chừng (503, mạng, quá giờ) → báo người dùng nói lại, dùng Web Speech API; sau 30 s mới hỏi lại health.

## Kiểm thử

```bash
cd FE
npm test            # unit (vitest)
npm run build       # tsc + vite build
npm run test:e2e    # E2E giọng nói (Playwright)
```

E2E (`e2e/voice.spec.ts`) dùng micro giả của Chromium phát file `BE/tests/fixtures/*.wav`, đi qua đường thật MediaRecorder → `/api/asr` → `/api/intent` → UI:

| Project | File âm thanh | Kiểm tra |
|---|---|---|
| `mic-transfer` | `transfer_kien_500k.wav` | thẻ xác nhận "Con trai Kiên", 500.000đ |
| `mic-confirm` | `confirm.wav` | nói "Đúng rồi" → giao dịch thành công, số dư 1.950.000đ |
| `mic-cancel` | `cancel.wav` | nói huỷ → về màn chính, số dư giữ 2.450.000đ |

- Playwright tự khởi động BE (`uv run uvicorn ...`) và FE. BE và model ASR phải cài xong trước.
- Mặc định BE chạy với `GEMINI_API_KEY` rỗng → intent dùng rules, kết quả ổn định. Muốn chạy với Gemini thật: `E2E_USE_GEMINI=1 npm run test:e2e`.
- Nếu BE (:8000) hoặc FE (:5173) đã chạy sẵn, Playwright dùng lại server đó, và chế độ Gemini/rules do server đó quyết định. Đặt `CI=1` để luôn khởi động server mới.
- Lần đầu cần tải trình duyệt: `npx playwright install chromium`.