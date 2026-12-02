import pytest
from fastapi.testclient import TestClient
from app.main import app, get_gemini


@pytest.fixture
def client():
    app.dependency_overrides[get_gemini] = lambda: None
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


def test_intent_endpoint_rules(client):
    r = client.post('/api/intent', json={'text': 'đóng tiền điện', 'stage': 'home'})
    assert r.status_code == 200 and r.json()['intent'] == 'electric_bill'


def test_health(client):
    assert client.get('/api/health').json() == {'status': 'ok', 'asr_ready': False}


def test_mock_data(client):
    assert {c['id'] for c in client.get('/api/mock-data').json()['contacts']} >= {'contact-kien', 'contact-ut', 'contact-lan', 'contact-vy'}


def test_empty_text_unknown(client):
    assert client.post('/api/intent', json={'text': '  '}).json()['intent'] == 'unknown'
