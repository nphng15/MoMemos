import re

from app.mock_data import BILLS, CONTACTS
from app.schemas import IntentRequest, IntentResult
from app.text_norm import normalize, parse_amount


def parse_rules(req: IntentRequest) -> IntentResult:
    text = normalize(req.text)
    if req.stage == 'confirm':
        if any(re.search(r'(?<![a-z0-9])' + re.escape(phrase) + r'(?![a-z0-9])', text) for phrase in ('huy', 'khong', 'chua dung', 'sai', 'thoi', 'bo qua', 'quay lai', 'sua lai')):
            return IntentResult(intent='cancel', reply='Bác đã hủy yêu cầu ạ.')
        if any(phrase in text for phrase in ('dung roi', 'dung', 'xac nhan', 'dong y', 'ok', 'chuyen di', 'chuyen luon', 'duoc roi', 'uk', 'vang')):
            return IntentResult(intent='confirm', reply='Bác đã xác nhận ạ.')

    matches = []
    for contact in CONTACTS:
        for alias in (contact['name'], contact['relationship'], *contact['aliases']):
            alias = normalize(alias)
            if alias and re.search(r'(?<![a-z0-9])' + re.escape(alias) + r'(?![a-z0-9])', text):
                matches.append((len(alias), contact, alias))
    best = max(matches, key=lambda match: match[0]) if matches else None
    contact = best[1] if best else None
    amount_text = re.sub(r'(?<![a-z0-9])' + re.escape(best[2]) + r'(?![a-z0-9])', ' ', text) if best else text
    amount = parse_amount(amount_text)
    for intent, phrases in (
        ('electric_bill', ('tien dien', 'hoa don dien', 'dong dien', 'evn')),
        ('water_bill', ('tien nuoc', 'hoa don nuoc', 'dong nuoc')),
        ('topup', ('nap dien thoai', 'nap card', 'nap the', 'mua the', 'dien thoai')),
    ):
        if any(phrase in text for phrase in phrases):
            default = 100_000 if intent == 'topup' else next(b['amount'] for b in BILLS if b['type'] == intent)
            return IntentResult(intent=intent, amount=amount if amount is not None else default, reply='Bác vui lòng kiểm tra thông tin ạ.')

    if any(phrase in text for phrase in ('chuyen', 'gui', 'cho')) or contact or req.pending:
        recipient_id = contact['id'] if contact else (req.pending.recipient_id if req.pending else None)
        amount = amount if amount is not None else (req.pending.amount if req.pending else None)
        missing = []
        if not recipient_id:
            missing.append('recipient')
        if amount is None:
            missing.append('amount')
        if not recipient_id:
            reply = 'Bác muốn chuyển tiền cho ai ạ? Bác chọn nhanh người thân bên dưới nhé.'
        elif amount is None:
            name = next((c['name'] for c in CONTACTS if c['id'] == recipient_id), recipient_id)
            reply = f'Bác muốn chuyển cho {name} bao nhiêu tiền ạ?'
        else:
            reply = 'Bác vui lòng kiểm tra thông tin ạ.'
        return IntentResult(intent='transfer', recipient_id=recipient_id, amount=amount, missing=missing, reply=reply)

    if not text:
        reply = 'Bác hãy bấm nút Micro để nói hoặc gõ yêu cầu vào ô bên dưới nhé.'
    else:
        reply = 'Bác thử nói hoặc gõ ngắn gọn như: "Chuyển cho con trai Kiên 500 ngàn", "Đóng tiền điện" hoặc "Nạp điện thoại 100 ngàn".'
    return IntentResult(intent='unknown', reply=reply)
