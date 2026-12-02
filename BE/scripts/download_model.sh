#!/usr/bin/env bash
# Download an offline Vietnamese ASR model (sherpa-onnx zipformer) into BE/models/.
# Usage: scripts/download_model.sh [2025-04-20|30M]   (default: 2025-04-20)
# Idempotent: does nothing if the model directory already has its files.
set -euo pipefail

BE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODELS_DIR="${BE_DIR}/models"
CHOICE="${1:-2025-04-20}"

case "${CHOICE}" in
  2025-04-20)
    # ~270 MB fp32, trained on ~70k hours of Vietnamese (default; better on real voices).
    MODEL_NAME="sherpa-onnx-zipformer-vi-2025-04-20"
    TARGET="${MODELS_DIR}/${MODEL_NAME}"
    HF="https://huggingface.co/csukuangfj/${MODEL_NAME}/resolve/main"
    FILES=(encoder-epoch-12-avg-8.onnx decoder-epoch-12-avg-8.onnx joiner-epoch-12-avg-8.onnx tokens.txt)
    if [[ -f "${TARGET}/tokens.txt" && -f "${TARGET}/encoder-epoch-12-avg-8.onnx" ]]; then
      echo "Model already present: ${TARGET}"; exit 0
    fi
    mkdir -p "${TARGET}"
    for f in "${FILES[@]}"; do
      echo "Downloading ${f}"
      curl -fL --retry 3 -o "${TARGET}/${f}.part" "${HF}/${f}" && mv "${TARGET}/${f}.part" "${TARGET}/${f}"
    done
    ;;
  30M)
    # ~33 MB int8, fastest; weaker on noisy / real-microphone speech.
    MODEL_NAME="sherpa-onnx-zipformer-vi-30M-int8-2026-02-09"
    TARGET="${MODELS_DIR}/${MODEL_NAME}"
    URL="https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/${MODEL_NAME}.tar.bz2"
    if [[ -f "${TARGET}/tokens.txt" && -f "${TARGET}/encoder.int8.onnx" ]]; then
      echo "Model already present: ${TARGET}"; exit 0
    fi
    mkdir -p "${MODELS_DIR}"
    TMP="$(mktemp -d)"; trap 'rm -rf "${TMP}"' EXIT
    echo "Downloading ${URL}"
    curl -fL --retry 3 -o "${TMP}/model.tar.bz2" "${URL}"
    tar -xjf "${TMP}/model.tar.bz2" -C "${MODELS_DIR}"
    ;;
  *)
    echo "Unknown model '${CHOICE}'. Use 2025-04-20 or 30M." >&2; exit 2 ;;
esac

echo "Model ready: ${TARGET}"
ls -lh "${TARGET}"