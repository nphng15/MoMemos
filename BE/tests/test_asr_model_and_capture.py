"""Model file discovery and optional recording capture for /api/asr."""

import json
from pathlib import Path

import numpy as np
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api_asr import router
from app.asr import resolve_model_files

FIXTURES = Path(__file__).parent / "fixtures"


def _touch(d: Path, *names: str) -> None:
    for n in names:
        (d / n).write_bytes(b"x")


def test_resolve_prefers_int8(tmp_path):
    _touch(tmp_path, "encoder.int8.onnx", "encoder.onnx", "decoder.onnx", "joiner.int8.onnx", "tokens.txt")
    files = resolve_model_files(tmp_path)
    assert files["encoder"].endswith("encoder.int8.onnx")
    assert files["decoder"].endswith("decoder.onnx")
    assert files["joiner"].endswith("joiner.int8.onnx")
    assert files["tokens"].endswith("tokens.txt")


def test_resolve_epoch_named_fp32(tmp_path):
    _touch(tmp_path, "encoder-epoch-12-avg-8.onnx", "decoder-epoch-12-avg-8.onnx",
           "joiner-epoch-12-avg-8.onnx", "tokens.txt")
    files = resolve_model_files(tmp_path)
    assert files["encoder"].endswith("encoder-epoch-12-avg-8.onnx")
    assert files["joiner"].endswith("joiner-epoch-12-avg-8.onnx")


def test_resolve_missing_raises(tmp_path):
    _touch(tmp_path, "encoder.onnx", "tokens.txt")
    with pytest.raises(FileNotFoundError, match="decoder"):
        resolve_model_files(tmp_path)


class _FakeASR:
    def transcribe(self, samples: np.ndarray) -> str:
        return "chuyển cho kiên"


def _client(save_dir):
    app = FastAPI()
    app.include_router(router)
    app.state.asr = _FakeASR()
    app.state.asr_ready = True
    app.state.asr_save_dir = save_dir
    return TestClient(app)


def test_recording_saved_when_enabled(tmp_path):
    data = (FIXTURES / "confirm.wav").read_bytes()
    r = _client(tmp_path).post("/api/asr", files={"audio": ("a.webm", data, "audio/webm")})
    assert r.status_code == 200
    audio_files = sorted(tmp_path.glob("*.webm"))
    assert len(audio_files) == 1 and audio_files[0].read_bytes() == data
    lines = (tmp_path / "transcripts.jsonl").read_text(encoding="utf-8").splitlines()
    entry = json.loads(lines[0])
    assert entry["file"] == audio_files[0].name
    assert entry["text"] == "chuyển cho kiên"
    assert isinstance(entry["duration_ms"], int)


def test_recording_not_saved_by_default(tmp_path):
    data = (FIXTURES / "confirm.wav").read_bytes()
    r = _client(None).post("/api/asr", files={"audio": ("a.webm", data, "audio/webm")})
    assert r.status_code == 200
    assert list(tmp_path.iterdir()) == []