# MoMo Trợ Lý Tối Giản — Backend

FastAPI (Python 3.12, quản lý bằng `uv`). Nhận giọng nói tiếng Việt offline bằng sherpa-onnx, hiểu câu lệnh bằng Gemini và tự chuyển sang bộ luật (rules) khi Gemini không dùng được.

| Endpoint | Việc làm |
|---|---|
| `GET /api/health` | `asr_ready` (model ASR đã tải), `gemini_configured` |
| `POST /api/asr` | nhận file ghi âm (`audio`, webm/ogg/wav) → `{ "text": ... }` |
| `POST /api/intent` | `{ text, stage, pending }` → intent, người nhận, số tiền, `source` (`gemini`/`rules`) |
| `GET /api/mock-data` | danh bạ, hoá đơn mẫu |

## Cài một lần

Cần `uv`, `ffmpeg` (giải mã webm/opus từ trình duyệt), `curl`, `tar`.

```bash
cd BE
uv sync -p 3.12
scripts/download_model.sh      # tải model sherpa-onnx zipformer-vi int8 vào BE/models/
cp .env.example .env           # điền GEMINI_API_KEY nếu muốn dùng Gemini
```

Không điền `GEMINI_API_KEY` thì BE vẫn chạy, chỉ dùng rules.

## Chạy

Từ gốc repo, chạy cả BE và FE:

```bash
scripts/dev.sh
```

Chỉ chạy BE: `cd BE && uv run uvicorn app.main:app --port 8000`.

## Kiểm thử

```bash
cd BE
uv run pytest            # unit + API, không gọi Gemini thật
uv run pytest -m live    # gọi Gemini thật (cần GEMINI_API_KEY trong .env)
```

E2E giọng nói (Playwright, micro giả) nằm ở FE — xem `FE/README.md`.

## Độ trễ đo được

| Bước | Thời gian |
|---|---|
| ASR giải mã (sherpa-onnx, CPU) | ~120 ms |
| Một request `/api/asr` trọn vẹn (gồm khởi chạy ffmpeg) | ~380–450 ms |
| Intent bằng Gemini | ~0,7–1,0 s |
| Intent bằng rules | gần như tức thì |

## Khi một phần bị hỏng

- **Gemini lỗi, hết hạn mức hoặc quá 4 s**: `/api/intent` tự trả kết quả rules (`source: "rules"`).
- **Model ASR chưa tải**: `/api/health` trả `asr_ready: false`, FE chuyển sang Web Speech API của trình duyệt.
- **BE tắt hẳn**: FE dùng Web Speech API và bộ phân tích câu lệnh cục bộ.