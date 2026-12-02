from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from app.config import Settings, get_settings
from app.main import app, get_gemini


@pytest.fixture
def client():
    app.dependency_overrides[get_gemini] = lambda: None
    # Point ASR at a missing dir so these tests never load the model (asr_ready stays False).
    app.dependency_overrides[get_settings] = lambda: Settings(asr_model_dir=Path('/nonexistent/asr-model'))
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


def test_intent_endpoint_rules(client):
    r = client.post('/api/intent', json={'text': 'đóng tiền điện', 'stage': 'home'})
    assert r.status_code == 200 and r.json()['intent'] == 'electric_bill'


def test_health(client):
    assert client.get('/api/health').json() == {'status': 'ok', 'asr_ready': False, 'gemini_configured': False}


def test_health_reports_gemini_configured(client):
    app.dependency_overrides[get_settings] = lambda: Settings(gemini_api_key='test-placeholder', asr_model_dir=Path('/nonexistent/asr-model'))
    assert client.get('/api/health').json()['gemini_configured'] is True


def test_cors_allows_127_origin(client):
    r = client.options('/api/intent', headers={'Origin': 'http://127.0.0.1:5173', 'Access-Control-Request-Method': 'POST'})
    assert r.headers.get('access-control-allow-origin') == 'http://127.0.0.1:5173'


def test_mock_data(client):
    assert {c['id'] for c in client.get('/api/mock-data').json()['contacts']} >= {'contact-kien', 'contact-ut', 'contact-lan', 'contact-vy'}


def test_empty_text_unknown(client):
    assert client.post('/api/intent', json={'text': '  '}).json()['intent'] == 'unknown'