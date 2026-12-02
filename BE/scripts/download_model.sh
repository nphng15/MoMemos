#!/usr/bin/env bash
# Download the offline Vietnamese ASR model (sherpa-onnx zipformer, int8) into BE/models/.
# Idempotent: does nothing if the model directory already has its files.
set -euo pipefail

MODEL_NAME="sherpa-onnx-zipformer-vi-30M-int8-2026-02-09"
URL="https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/${MODEL_NAME}.tar.bz2"

BE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODELS_DIR="${BE_DIR}/models"
TARGET="${MODELS_DIR}/${MODEL_NAME}"

if [[ -f "${TARGET}/tokens.txt" && -f "${TARGET}/encoder.int8.onnx" && -f "${TARGET}/decoder.onnx" && -f "${TARGET}/joiner.int8.onnx" ]]; then
  echo "Model already present: ${TARGET}"
  exit 0
fi

mkdir -p "${MODELS_DIR}"
TMP="$(mktemp -d)"
trap 'rm -rf "${TMP}"' EXIT

echo "Downloading ${URL}"
curl -fL --retry 3 -o "${TMP}/model.tar.bz2" "${URL}"
tar -xjf "${TMP}/model.tar.bz2" -C "${MODELS_DIR}"
echo "Model ready: ${TARGET}"
ls -lh "${TARGET}"