import asyncio
import logging
from typing import Protocol

from app.config import get_settings
from app.mock_data import BILLS, CONTACTS, contact_ids
from app.nlu_rules import parse_rules
from app.schemas import IntentRequest, IntentResult

logger = logging.getLogger(__name__)

CHECK_REPLY = 'Bác vui lòng kiểm tra thông tin ạ.'
CONFIRM_UNCLEAR_REPLY = 'Bác nói "Đúng rồi" để chuyển, hoặc nói "Hủy" để dừng lại nhé.'
UNKNOWN_REPLY = 'Bác thử nói hoặc gõ ngắn gọn như: "Chuyển cho con trai Kiên 500 ngàn", "Đóng tiền điện" hoặc "Nạp điện thoại 100 ngàn".'
DEFAULT_AMOUNTS = {**{b['type']: b['amount'] for b in BILLS}, 'topup': 100_000}


class IntentParser(Protocol):
    async def parse(self, req: IntentRequest) -> IntentResult: ...


def _transfer_reply(recipient_id: str | None, amount: int | None) -> str:
    if not recipient_id:
        return 'Bác muốn chuyển tiền cho ai ạ? Bác chọn nhanh người thân bên dưới nhé.'
    if amount is None:
        name = next(c['name'] for c in CONTACTS if c['id'] == recipient_id)
        return f'Bác muốn chuyển cho {name} bao nhiêu tiền ạ?'
    return CHECK_REPLY


def sanitize(res: IntentResult, req: IntentRequest) -> IntentResult:
    """Make a (possibly LLM-produced) result safe for the FE: valid ids, positive amounts, consistent `missing`."""
    res = res.model_copy()
    if req.stage == 'home' and res.intent in ('confirm', 'cancel'):
        return IntentResult(intent='unknown', reply=UNKNOWN_REPLY, source=res.source)
    if req.stage == 'confirm' and res.intent == 'confirm':
        # Safety net: a transaction is only confirmed when the rules agree it is a clear "yes".
        # Anything else (cancel, deferral, edit, a new request) uses the rules' reading of it.
        rules = parse_rules(req)
        if rules.intent == 'unknown':
            return IntentResult(intent='unknown', reply=CONFIRM_UNCLEAR_REPLY, source=res.source)
        if rules.intent != 'confirm':
            res = rules.model_copy(update={'source': res.source})
    if res.recipient_id is not None and res.recipient_id not in contact_ids():
        res.recipient_id = None
    if res.amount is not None and res.amount <= 0:
        res.amount = None
    if res.intent == 'transfer':
        res.missing = [name for name, value in (('recipient', res.recipient_id), ('amount', res.amount)) if value is None]
        # Always rebuild: a Gemini reply may describe a recipient/amount that sanitize just removed.
        res.reply = _transfer_reply(res.recipient_id, res.amount)
        return res
    res.recipient_id = None
    res.missing = []
    if res.intent in DEFAULT_AMOUNTS and res.amount is None:
        res.amount = DEFAULT_AMOUNTS[res.intent]
    if not res.reply.strip():
        res.reply = UNKNOWN_REPLY if res.intent == 'unknown' else CHECK_REPLY
    return res


async def understand(req: IntentRequest, gemini: IntentParser | None, timeout_s: float | None = None) -> IntentResult:
    """Try Gemini within the timeout; any failure (timeout, quota, bad JSON) falls back to rule-based parsing."""
    result = None
    if gemini is not None and req.text.strip():
        timeout = get_settings().gemini_timeout_s if timeout_s is None else timeout_s
        try:
            result = await asyncio.wait_for(gemini.parse(req), timeout)
        except Exception as exc:
            logger.warning('Gemini NLU failed, using rules: %s', type(exc).__name__)
    if result is None:
        result = parse_rules(req)
    return sanitize(result, req)