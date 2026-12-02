"""POST /api/asr: audio upload -> Vietnamese transcript."""

import json
import logging
import shutil
import time
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel

from app.asr import DEFAULT_MODEL_DIR, AudioDecodeError, AudioToolError, SherpaASR, decode_audio

logger = logging.getLogger(__name__)

router = APIRouter()


class ASRResponse(BaseModel):
    text: str
    duration_ms: int  # server processing time (decode + transcribe)


def load_asr(app: FastAPI, model_dir: Path = DEFAULT_MODEL_DIR) -> None:
    """Load the recognizer into app.state; degrade to asr_ready=False if ffmpeg or the model is missing."""
    model_dir = Path(model_dir)
    if shutil.which("ffmpeg") is None:
        # Without ffmpeg every upload would fail to decode; let the FE use browser speech instead.
        logger.warning("ffmpeg not found on PATH; server ASR disabled. /api/asr will return 503.")
        app.state.asr = None
        app.state.asr_ready = False
        return
    if not model_dir.is_dir():
        logger.warning("ASR model not found at %s; run scripts/download_model.sh. /api/asr will return 503.", model_dir)
        app.state.asr = None
        app.state.asr_ready = False
        return
    app.state.asr = SherpaASR(model_dir)
    app.state.asr_ready = True
    logger.info("ASR model loaded from %s", model_dir)


def _save_recording(save_dir: Path, data: bytes, filename: str | None, text: str, duration_ms: int) -> None:
    """Keep the raw upload + transcript so models can be compared on real voices (ASR_SAVE_DIR)."""
    save_dir.mkdir(parents=True, exist_ok=True)
    suffix = Path(filename or "").suffix or ".webm"
    name = datetime.now().strftime("%Y%m%d-%H%M%S-%f") + suffix
    (save_dir / name).write_bytes(data)
    entry = {"file": name, "text": text, "duration_ms": duration_ms}
    with (save_dir / "transcripts.jsonl").open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(entry, ensure_ascii=False) + "\n")


def _decode_and_transcribe(asr: SherpaASR, data: bytes) -> str:
    return asr.transcribe(decode_audio(data))


@router.post("/api/asr", response_model=ASRResponse)
async def transcribe_audio(request: Request, audio: UploadFile = File(...)) -> ASRResponse:
    asr: SherpaASR | None = getattr(request.app.state, "asr", None)
    if asr is None:
        raise HTTPException(status_code=503, detail="ASR model is not loaded")
    data = await audio.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty audio upload")
    start = time.perf_counter()
    try:
        text = await run_in_threadpool(_decode_and_transcribe, asr, data)
    except AudioToolError as exc:
        logger.error("ffmpeg failed: %s", exc)
        raise HTTPException(status_code=503, detail="Audio decoder unavailable") from exc
    except AudioDecodeError as exc:
        raise HTTPException(status_code=400, detail=f"Could not decode audio: {exc}") from exc
    duration_ms = int((time.perf_counter() - start) * 1000)
    save_dir: Path | None = getattr(request.app.state, "asr_save_dir", None)
    if save_dir is not None:
        try:
            _save_recording(Path(save_dir), data, audio.filename, text, duration_ms)
        except OSError as exc:  # never break recognition because capture failed
            logger.warning("Could not save recording: %s", exc)
    return ASRResponse(text=text, duration_ms=duration_ms)