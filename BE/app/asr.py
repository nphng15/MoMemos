"""Offline Vietnamese speech recognition with sherpa-onnx (zipformer transducer)."""

import subprocess
import threading
from pathlib import Path

import numpy as np
import sherpa_onnx

SAMPLE_RATE = 16000
MIN_SECONDS = 0.3
DEFAULT_MODEL_NAME = "sherpa-onnx-zipformer-vi-2025-04-20"
DEFAULT_MODEL_DIR = Path(__file__).resolve().parent.parent / "models" / DEFAULT_MODEL_NAME

_FFMPEG_CMD = [
    "ffmpeg", "-v", "quiet", "-i", "pipe:0",
    "-f", "f32le", "-ac", "1", "-ar", str(SAMPLE_RATE), "pipe:1",
]


class AudioDecodeError(Exception):
    """Raised when the uploaded bytes cannot be decoded to audio (client problem: 400)."""


class AudioToolError(Exception):
    """Raised when ffmpeg itself is missing, not runnable or hangs (server problem: 503)."""


def decode_audio(data: bytes) -> np.ndarray:
    """Decode any ffmpeg-readable audio (wav, webm/opus, mp3...) to float32 mono 16 kHz."""
    if not data:
        raise AudioDecodeError("empty audio")
    try:
        proc = subprocess.run(_FFMPEG_CMD, input=data, capture_output=True, timeout=30)
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise AudioToolError(f"ffmpeg unavailable: {exc}") from exc
    if proc.returncode != 0:
        raise AudioDecodeError(f"ffmpeg exited with code {proc.returncode}")
    samples = np.frombuffer(proc.stdout, dtype=np.float32)
    if samples.size == 0:
        raise AudioDecodeError("no audio samples decoded")
    return samples


def _pick(model_dir: Path, part: str) -> str:
    """Find <part>*.onnx, preferring the int8 variant when both exist."""
    candidates = sorted(model_dir.glob(f"{part}*.onnx"))
    int8 = [p for p in candidates if ".int8." in p.name]
    chosen = int8 or candidates
    if not chosen:
        raise FileNotFoundError(f"no {part}*.onnx in {model_dir}")
    return str(chosen[0])


def resolve_model_files(model_dir: Path) -> dict[str, str]:
    """Locate encoder/decoder/joiner/tokens in a sherpa-onnx transducer model directory.

    Handles both release layouts: `encoder.int8.onnx` (30M int8) and
    `encoder-epoch-12-avg-8.onnx` (2025-04-20 fp32).
    """
    model_dir = Path(model_dir)
    tokens = model_dir / "tokens.txt"
    files = {part: _pick(model_dir, part) for part in ("encoder", "decoder", "joiner")}
    if not tokens.is_file():
        raise FileNotFoundError(f"no tokens.txt in {model_dir}")
    files["tokens"] = str(tokens)
    return files


class SherpaASR:
    """One shared recognizer; a lock serialises decoding (enough for a single-user demo)."""

    def __init__(self, model_dir: Path, num_threads: int = 4) -> None:
        self._recognizer = sherpa_onnx.OfflineRecognizer.from_transducer(
            **resolve_model_files(Path(model_dir)),
            num_threads=num_threads,
            decoding_method="greedy_search",
        )
        self._lock = threading.Lock()

    def transcribe(self, samples: np.ndarray) -> str:
        if len(samples) < int(MIN_SECONDS * SAMPLE_RATE):
            return ""
        samples = np.ascontiguousarray(samples, dtype=np.float32)
        with self._lock:
            stream = self._recognizer.create_stream()
            stream.accept_waveform(SAMPLE_RATE, samples)
            self._recognizer.decode_stream(stream)
            text = stream.result.text
        # The model emits UPPERCASE; the NLU and UI expect lowercase.
        return text.strip().lower()