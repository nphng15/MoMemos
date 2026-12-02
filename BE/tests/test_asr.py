import subprocess
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.asr import DEFAULT_MODEL_DIR, AudioDecodeError, SherpaASR, decode_audio
from app.api_asr import load_asr, router
from app.nlu_rules import parse_rules
from app.schemas import IntentRequest

FIXTURES = Path(__file__).parent / "fixtures"

pytestmark = pytest.mark.skipif(
    not DEFAULT_MODEL_DIR.is_dir(),
    reason=f"ASR model missing at {DEFAULT_MODEL_DIR}; run BE/scripts/download_model.sh",
)


def read(name: str) -> bytes:
    return (FIXTURES / name).read_bytes()


@pytest.fixture(scope="module")
def asr() -> SherpaASR:
    return SherpaASR(DEFAULT_MODEL_DIR)


@pytest.fixture(scope="module")
def client() -> TestClient:
    app = FastAPI()
    app.include_router(router)
    load_asr(app)
    return TestClient(app)


def test_transcribe_transfer(asr):
    text = asr.transcribe(decode_audio(read("transfer_kien_500k.wav"))).lower()
    assert "kiên" in text and "năm trăm" in text


def test_transcribe_confirm(asr):
    assert "đúng" in asr.transcribe(decode_audio(read("confirm.wav"))).lower()


def test_transcribe_returns_lowercase(asr):
    text = asr.transcribe(decode_audio(read("cancel.wav")))
    assert text and text == text.lower()


def test_silence_returns_empty_or_short(asr):
    assert len(asr.transcribe(decode_audio(read("silence.wav"))).strip()) <= 3


def test_too_short_audio_returns_empty(asr):
    samples = decode_audio(read("confirm.wav"))[: int(16000 * 0.2)]
    assert asr.transcribe(samples) == ""


def test_decode_audio_format():
    samples = decode_audio(read("confirm.wav"))
    assert samples.dtype.name == "float32" and samples.ndim == 1
    assert 0.3 * 16000 < len(samples) < 5 * 16000


def test_decode_garbage_raises():
    with pytest.raises(AudioDecodeError):
        decode_audio(b"not audio")


def test_decode_empty_raises():
    with pytest.raises(AudioDecodeError):
        decode_audio(b"")


def test_api_asr(client):
    r = client.post("/api/asr", files={"audio": ("a.wav", read("electric.wav"), "audio/wav")})
    assert r.status_code == 200
    body = r.json()
    assert "điện" in body["text"]
    assert isinstance(body["duration_ms"], int) and body["duration_ms"] >= 0


def test_api_asr_garbage_400(client):
    r = client.post("/api/asr", files={"audio": ("a.webm", b"xx", "audio/webm")})
    assert r.status_code == 400
    assert "detail" in r.json()


def test_api_asr_empty_400(client):
    r = client.post("/api/asr", files={"audio": ("a.webm", b"", "audio/webm")})
    assert r.status_code == 400


def test_api_asr_webm_opus(client, tmp_path):
    src = FIXTURES / "confirm.wav"
    dst = tmp_path / "confirm.webm"
    subprocess.run(
        ["ffmpeg", "-v", "quiet", "-y", "-i", str(src), "-c:a", "libopus", str(dst)],
        check=True,
    )
    r = client.post("/api/asr", files={"audio": ("a.webm", dst.read_bytes(), "audio/webm")})
    assert r.status_code == 200
    assert "đúng" in r.json()["text"]


def test_api_asr_503_when_model_missing(tmp_path):
    app = FastAPI()
    app.include_router(router)
    load_asr(app, tmp_path / "no-such-model")
    assert app.state.asr is None and app.state.asr_ready is False
    r = TestClient(app).post("/api/asr", files={"audio": ("a.wav", read("confirm.wav"), "audio/wav")})
    assert r.status_code == 503


def test_end_to_end_asr_then_rules(client):
    r = client.post("/api/asr", files={"audio": ("a.wav", read("transfer_kien_500k.wav"), "audio/wav")})
    assert r.status_code == 200
    result = parse_rules(IntentRequest(text=r.json()["text"], stage="home"))
    assert result.intent == "transfer"
    assert result.recipient_id == "contact-kien"
    assert result.amount == 500000