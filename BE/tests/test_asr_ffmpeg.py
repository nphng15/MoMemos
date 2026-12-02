"""ffmpeg missing/broken must disable server ASR (503 / asr_ready False), never a 400 "say it again"."""

import subprocess

import numpy as np
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app import api_asr, asr
from app.api_asr import load_asr, router


def test_load_asr_without_ffmpeg_is_not_ready(tmp_path, monkeypatch, caplog):
    monkeypatch.setattr(api_asr.shutil, 'which', lambda name: None)
    app = FastAPI()
    load_asr(app, tmp_path)  # tmp_path exists: only the missing ffmpeg can make it not ready
    assert app.state.asr is None and app.state.asr_ready is False
    assert 'ffmpeg' in caplog.text


class FakeASR:
    def transcribe(self, samples: np.ndarray) -> str:
        return 'never called'


def _client() -> TestClient:
    app = FastAPI()
    app.include_router(router)
    app.state.asr = FakeASR()
    app.state.asr_ready = True
    return TestClient(app)


@pytest.mark.parametrize('exc', [FileNotFoundError('ffmpeg'), PermissionError('ffmpeg'), subprocess.TimeoutExpired('ffmpeg', 30)])
def test_ffmpeg_failure_is_503(monkeypatch, exc):
    def boom(*args, **kwargs):
        raise exc
    monkeypatch.setattr(asr.subprocess, 'run', boom)
    r = _client().post('/api/asr', files={'audio': ('a.webm', b'some-bytes', 'audio/webm')})
    assert r.status_code == 503


def test_ffmpeg_bad_input_is_still_400(monkeypatch):
    monkeypatch.setattr(asr.subprocess, 'run', lambda *a, **k: subprocess.CompletedProcess(a, 1, b'', b''))
    r = _client().post('/api/asr', files={'audio': ('a.webm', b'xx', 'audio/webm')})
    assert r.status_code == 400
