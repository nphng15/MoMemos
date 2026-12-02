#!/usr/bin/env bash
# Chạy demo: BE (FastAPI, cổng 8000) + FE (Vite, cổng 5173). Ctrl+C để dừng cả hai.
# Cần làm trước một lần: xem BE/README.md (uv sync, tải model, tạo .env).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

pids=()
cleanup() {
  trap - INT TERM EXIT
  for pid in "${pids[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
  wait 2>/dev/null || true
}
trap cleanup INT TERM EXIT

(cd "$ROOT/BE" && exec uv run uvicorn app.main:app --host 127.0.0.1 --port 8000) &
pids+=($!)

# Gọi thẳng entry của Vite (không qua npm) để Ctrl+C dừng đúng tiến trình.
(cd "$ROOT/FE" && exec node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173) &
pids+=($!)

echo "BE: http://127.0.0.1:8000/api/health"
echo "FE: http://127.0.0.1:5173"

# Một tiến trình thoát (lỗi cổng, thiếu model...) thì dừng luôn tiến trình còn lại.
wait -n