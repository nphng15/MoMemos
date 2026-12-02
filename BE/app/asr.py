"""Offline Vietnamese speech recognition with sherpa-onnx (zipformer transducer, int8)."""

import subprocess
import threading
from pathlib import Path

import numpy as np
import sherpa_onnx

SAMPLE_RATE = 16000
MIN_SECONDS = 0.3
DEFAULT_MODEL_DIR = (
    Path(__file__).resolve().parent.parent / "models" / "sherpa-onnx-zipformer-vi-30M-int8-2026-02-09"
)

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


class SherpaASR:
    """One shared recognizer; a lock serialises decoding (enough for a single-user demo)."""

    def __init__(self, model_dir: Path, num_threads: int = 4) -> None:
        model_dir = Path(model_dir)
        self._recognizer = sherpa_onnx.OfflineRecognizer.from_transducer(
            encoder=str(model_dir / "encoder.int8.onnx"),
            decoder=str(model_dir / "decoder.onnx"),
            joiner=str(model_dir / "joiner.int8.onnx"),
            tokens=str(model_dir / "tokens.txt"),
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