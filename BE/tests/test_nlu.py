import asyncio

from app.nlu import understand
from app.schemas import IntentRequest, IntentResult


class SlowGemini:
    async def parse(self, req):
        await asyncio.sleep(10)


class BadGemini:
    async def parse(self, req):
        return IntentResult(intent='transfer', recipient_id='contact-ghost', amount=-5, missing=[], reply='', source='gemini')


class BoomGemini:
    async def parse(self, req):
        raise RuntimeError('quota')


def test_timeout_falls_back():
    result = asyncio.run(understand(IntentRequest(text='chuyển cho kiên năm trăm nghìn'), SlowGemini(), 0.1))
    assert result.source == 'rules' and result.amount == 500_000


def test_error_falls_back():
    assert asyncio.run(understand(IntentRequest(text='đóng tiền điện'), BoomGemini())).source == 'rules'


def test_no_gemini_uses_rules():
    assert asyncio.run(understand(IntentRequest(text='đóng tiền điện'), None)).source == 'rules'


def test_invalid_output_is_sanitized():
    result = asyncio.run(understand(IntentRequest(text='x'), BadGemini()))
    assert result.recipient_id is None and result.amount is None
    assert set(result.missing) == {'recipient', 'amount'} and result.reply


def test_home_confirmation_is_unknown():
    class Confirm:
        async def parse(self, req):
            return IntentResult(intent='confirm', reply='OK', source='gemini')
    assert asyncio.run(understand(IntentRequest(text='đúng rồi'), Confirm())).intent == 'unknown'


def test_bill_without_amount_gets_default():
    class NoAmount:
        async def parse(self, req):
            return IntentResult(intent='electric_bill', recipient_id='contact-kien', reply='', source='gemini')
    result = asyncio.run(understand(IntentRequest(text='đóng tiền điện'), NoAmount()))
    assert result.amount == 685_000 and result.recipient_id is None and result.reply


def test_valid_gemini_result_is_kept():
    class Good:
        async def parse(self, req):
            return IntentResult(intent='transfer', recipient_id='contact-ut', amount=250_000, missing=['amount'], reply='Bác vui lòng kiểm tra thông tin ạ.', source='gemini')
    result = asyncio.run(understand(IntentRequest(text='chuyển cho út'), Good()))
    assert (result.source, result.recipient_id, result.amount, result.missing) == ('gemini', 'contact-ut', 250_000, [])