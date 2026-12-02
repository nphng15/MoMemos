#!/usr/bin/env bash
# Generate Vietnamese TTS test fixtures (16 kHz mono wav) into BE/tests/fixtures/.
# Requires: uvx (edge-tts, needs internet), ffmpeg.
set -euo pipefail

BE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${BE_DIR}/tests/fixtures"
VOICE="vi-VN-HoaiMyNeural"
mkdir -p "${OUT}"
TMP="$(mktemp -d)"
trap 'rm -rf "${TMP}"' EXIT

make_wav() {
  local name="$1" text="$2"
  uvx edge-tts --voice "${VOICE}" --text "${text}" --write-media "${TMP}/${name}.mp3"
  ffmpeg -v quiet -y -i "${TMP}/${name}.mp3" -ac 1 -ar 16000 -c:a pcm_s16le "${OUT}/${name}.wav"
  echo "wrote ${OUT}/${name}.wav"
}

make_wav transfer_kien_500k "Chuyển cho con trai Kiên năm trăm nghìn"
make_wav electric "Đóng tiền điện tháng này giúp bác"
make_wav topup_100k "Nạp điện thoại một trăm nghìn"
make_wav confirm "Đúng rồi"
make_wav cancel "Không đúng, hủy đi"

ffmpeg -v quiet -y -f lavfi -i anullsrc=r=16000:cl=mono -t 1 -c:a pcm_s16le "${OUT}/silence.wav"
echo "wrote ${OUT}/silence.wav"