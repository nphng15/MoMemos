"""Real app.main.app with lifespan: ASR router mounted and model loaded at startup."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import app, get_gemini

FIXTURES = Path(__file__).parent / 'fixtures'
MODEL_DIR = Settings().asr_model_dir

pytestmark = pytest.mark.skipif(not MODEL_DIR.is_dir(), reason=f'ASR model missing at {MODEL_DIR}')


@pytest.fixture(scope='module')
def client():
    # Default Settings(): real model dir, no Gemini key -> no network, BE/.env never read.
    app.dependency_overrides[get_gemini] = lambda: None
    app.dependency_overrides[get_settings] = lambda: Settings()
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


def test_health_reports_asr_ready(client):
    assert client.get('/api/health').json() == {'status': 'ok', 'asr_ready': True, 'gemini_configured': False}


def test_asr_endpoint_transcribes_fixture(client):
    with open(FIXTURES / 'electric.wav', 'rb') as f:
        r = client.post('/api/asr', files={'audio': ('electric.wav', f, 'audio/wav')})
    assert r.status_code == 200
    assert 'điện' in r.json()['text'].lower()
