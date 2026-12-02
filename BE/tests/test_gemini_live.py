import asyncio
import time

import pytest

from app.config import get_settings
from app.nlu_gemini import GeminiNLU
from app.schemas import IntentRequest

pytestmark = pytest.mark.live

CASES = [
    (IntentRequest(text='chuyển cho thằng út hai trăm năm mươi nghìn'), {'intent': 'transfer', 'recipient_id': 'contact-ut', 'amount': 250_000}),
    (IntentRequest(text='đóng tiền nước nhà mình'), {'intent': 'water_bill'}),
    (IntentRequest(text='không phải đâu', stage='confirm'), {'intent': 'cancel'}),
    (IntentRequest(text='đừng chuyển', stage='confirm'), {'intent': 'cancel'}),
    (IntentRequest(text='ừ đúng rồi chuyển đi', stage='confirm'), {'intent': 'confirm'}),
]


def test_gemini_live():
    settings = get_settings()
    if not settings.gemini_api_key:
        pytest.skip('GEMINI_API_KEY not configured')
    gemini = GeminiNLU(settings)

    async def run():
        latencies = []
        for req, expected in CASES:
            start = time.perf_counter()
            result = await gemini.parse(req)
            latencies.append(time.perf_counter() - start)
            assert result.source == 'gemini'
            for key, value in expected.items():
                assert getattr(result, key) == value, (req.text, result)
        return latencies

    latencies = asyncio.run(run())
    print(f'\nGemini latency avg={sum(latencies) / len(latencies):.2f}s each={[round(x, 2) for x in latencies]}')