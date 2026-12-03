# Momemos — Hướng dẫn cài đặt & chạy ứng dụng Web
**Nhóm:** GeneratedByAI

**Thành viên:**

| STT | Họ và tên |
|:---:|-----------|
| 1 | Phan Trung Kiên |
| 2 | Trần Nam Phong |
| 3 | Đinh Lâm Quốc Huy|

**Momemos** là giao diện một cửa ngõ chữ to, độ tương phản cao dành cho người lớn tuổi và người khuyết tật (MoMo Tech Contest 2026), hỗ trợ ra lệnh bằng **giọng nói tiếng Việt**, **gõ câu ngắn**, hoặc **chạm nhanh** từ các gợi ý quen thuộc.

---

## 1. Cấu trúc thư mục dự án

```text
Momemos/
├── FE/                 # Giao diện Web (React + TypeScript + Vite + Tailwind CSS)
├── BE/                 # Máy chủ API (FastAPI + sherpa-onnx ASR + Gemini NLU / Rules)
├── scripts/dev.sh      # Script chạy đồng thời cả BE (:8000) và FE (:5173)
└── docs/               # Tài liệu thiết kế & backlog
```

> **Lưu ý:** Trong repo đã có hướng dẫn chi tiết riêng cho từng phần tại [BE/README.md](BE/README.md) và [FE/README.md](FE/README.md). File `README.md` này tổng hợp đầy đủ các bước để người dùng mới có thể cài đặt và chạy toàn bộ ứng dụng web từ đầu.

---

## 2. Yêu cầu trước khi cài đặt

- **Node.js** (khuyên dùng bản LTS `>= 20`) và `npm`
- **uv** (trình quản lý Python cho BE; `uv` sẽ tự tải **Python 3.12** nếu máy chưa có)
- **ffmpeg** (cần cho BE để giải mã âm thanh `.webm`/`.opus` từ trình duyệt)
- **Git Bash** (trên Windows, để chạy các script `.sh` như `download_model.sh` hoặc `scripts/dev.sh`)
- Trình duyệt **Google Chrome** hoặc **Microsoft Edge** (hỗ trợ đầy đủ Web Speech API và MediaRecorder tiếng Việt)

---

## 3. Chạy nhanh chỉ Frontend (không cần cài Backend)

Nếu chỉ muốn xem và thử giao diện + nhận diện giọng nói bằng trình duyệt (không cần nhận diện ASR offline trên server hay Gemini API):

```powershell
cd FE
npm ci
npm run dev
```

> **Mẹo trên Windows PowerShell:** Nếu gặp lỗi `running scripts is disabled on this system` với `npm`, hãy thay `npm` bằng `npm.cmd` (ví dụ `npm.cmd ci`, `npm.cmd run dev`).

Mở trình duyệt tại `http://localhost:5173` (hoặc `http://127.0.0.1:5173`). Khi không có BE, FE tự động dùng **Web Speech API** của trình duyệt và bộ phân tích câu lệnh cục bộ.

---

## 4. Cài đặt đầy đủ cả Backend & Frontend (chỉ làm 1 lần)

### Bước 1: Cài `uv` và `ffmpeg`

**Trên Windows (PowerShell):**
```powershell
winget install --id=astral-sh.uv -e
winget install --id=Gyan.FFmpeg -e
```
*Sau khi cài xong, đóng và mở lại cửa sổ PowerShell mới để nhận lệnh `uv` và `ffmpeg`.*

*(Hoặc nếu máy đã có sẵn Python & `pip`, bạn có thể cài nhanh `uv` bằng `python -m pip install uv` và gọi `python -m uv ...` ngay trong terminal hiện tại.)*

**Trên macOS (Homebrew):**
```bash
brew install uv ffmpeg
```

### Bước 2: Cài đặt Backend (`BE/`)

1. Cài các thư viện Python 3.12:
   ```powershell
   cd BE
   uv sync -p 3.12
   ```
2. Tạo file cấu hình môi trường `BE/.env` và gắn **Gemini API Key** của riêng bạn:
   - **Windows PowerShell:** `Copy-Item .env.example .env`
   - **macOS / Linux / Git Bash:** `cp .env.example .env`
   - Lấy API Key miễn phí tại **Google AI Studio**: <https://aistudio.google.com/apikey> (đăng nhập tài khoản Google → bấm **Create API key** → sao chép key).
   - Mở file `BE/.env` bằng trình soạn thảo (Notepad / VS Code) và dán key của bạn vào dòng `GEMINI_API_KEY`:
     ```env
     GEMINI_API_KEY=dan_api_key_cua_ban_vao_day
     GEMINI_MODEL=gemini-flash-lite-latest
     ```
   - **Bảo mật API Key:** Repo **không** đi kèm API key sẵn. File `BE/.env` đã được khai báo trong `.gitignore`, nên key cá nhân của bạn chỉ nằm trên máy cục bộ và sẽ **không bị đẩy lên GitHub**. Tuyệt đối không sửa trực tiếp key vào file `.env.example` hay code nguồn.
   - *(Tuỳ chọn)* Nếu chưa có key hoặc để trống `GEMINI_API_KEY=`, BE vẫn chạy bình thường bằng bộ phân tích luật (`rules`).
3. Tải model nhận diện giọng nói tiếng Việt offline (`sherpa-onnx` vào `BE/models/`):
   - Chạy bằng **Git Bash** (trên Windows) hoặc Terminal (macOS/Linux) tại thư mục `BE/`:
     ```bash
     bash scripts/download_model.sh
     ```

### Bước 3: Cài đặt Frontend (`FE/`)

```powershell
cd FE
npm ci
```
*(Trên Windows PowerShell, dùng `npm.cmd ci` nếu bị chặn script `.ps1`.)*

---

## 5. Chạy ứng dụng Web (BE + FE)

### Cách 1: Chạy 1 lệnh bằng Git Bash / macOS / Linux

Từ thư mục gốc `Momemos/`:
```bash
bash scripts/dev.sh
```

### Cách 2: Mở 2 cửa sổ PowerShell trên Windows

- **Terminal 1 — Chạy Backend (cổng `8000`):**
  ```powershell
  cd BE
  uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
  ```
- **Terminal 2 — Chạy Frontend (cổng `5173`, tự proxy `/api/*` sang `:8000`):**
  ```powershell
  cd FE
  npm.cmd run dev -- --host 127.0.0.1 --port 5173
  ```

### Truy cập để kiểm tra
- **Ứng dụng Web (FE):** `http://127.0.0.1:5173`
- **Kiểm tra sức khỏe BE:** `http://127.0.0.1:8000/api/health`
  - `"asr_ready": true`: micro trên web sẽ ghi âm và gửi về server `/api/asr` → `/api/intent`. Nếu `false` (do chưa tải model hoặc thiếu `ffmpeg`), FE tự chuyển về Web Speech API của trình duyệt.
  - `"gemini_configured": true`: đã nhận `GEMINI_API_KEY` từ `BE/.env` và dùng model Gemini để hiểu câu lệnh tự nhiên (nếu `false`, lỗi hoặc hết hạn mức, `/api/intent` tự chuyển về bộ `rules`). *(Lưu ý: nếu bạn mới thêm hoặc đổi key trong `BE/.env`, hãy tắt và chạy lại server BE để nạp key mới.)*

---

## 6. Cách dùng & Test nhanh trên giao diện

1. **Cách 1 — Nói tự nhiên:** Bấm nút hồng **Giữ để nói** (hoặc chạm để bắt đầu/dừng), thử nói:
   - `"Chuyển cho con trai Kiên 500 ngàn"`
   - `"Đóng tiền điện tháng này giúp bác"`
   - `"Nạp điện thoại 100 ngàn"`
2. **Cách 2 — Gõ ngắn:** Nhập vào ô phía trên, ví dụ `chuyển Kiên 500k`, rồi bấm **Gửi**. Nếu gõ thiếu thông tin (ví dụ chỉ gõ `chuyển Kiên`), app sẽ hiện nút chọn nhanh số tiền hoặc người nhận.
3. **Cách 3 — Chạm nhanh:** Chọn 1 trong 3 nút gợi ý sẵn (*Chuyển tiền cho con*, *Đóng tiền điện*, *Nạp điện thoại*).
4. **Xác nhận giao dịch:** Màn hình hiện thẻ xác nhận chữ lớn kèm giọng đọc AI; bấm nút xanh **Đúng rồi — Chuyển ngay** hoặc nói `"Đúng rồi"` để hoàn tất (nói `"Hủy"` hoặc bấm **Sửa lại yêu cầu** để quay về).

---

## 7. Chạy kiểm thử tự động & Build

### Backend (`BE/`)
```powershell
cd BE
uv run pytest            # Chạy unit test + API test (dùng rules, không gọi Gemini)
uv run pytest -m live    # Test gọi Gemini API thật (cần GEMINI_API_KEY trong BE/.env)
```

### Frontend (`FE/`)
```powershell
cd FE
npm.cmd test             # Unit test (Vitest)
npm.cmd run build        # Kiểm tra TypeScript (tsc -b) và build production
```

Chạy E2E giọng nói bằng Playwright (tự khởi động BE & FE và giả lập micro bằng file `.wav` mẫu):
```powershell
cd FE
npx.cmd playwright install chromium   # Chỉ chạy lần đầu
npm.cmd run test:e2e
```

---

## 8. Xử lý một số lỗi thường gặp

- **`npm : ... running scripts is disabled on this system` (Windows PowerShell):** Dùng `npm.cmd` và `npx.cmd` thay cho `npm` và `npx`.
- **`uv : The term 'uv' is not recognized`:** Đóng và mở lại cửa sổ PowerShell sau khi cài bằng `winget`, hoặc cài qua `python -m pip install uv` rồi dùng `python -m uv ...`.
- **Nút Micro báo trình duyệt không hỗ trợ:** Mở bằng **Chrome** hoặc **Edge** trên `http://127.0.0.1:5173` / `http://localhost:5173` (truy cập qua IP mạng LAN không có HTTPS có thể bị trình duyệt chặn quyền Micro), hoặc bấm trực tiếp các câu nói mẫu hiển thị bên dưới nút Micro.
