import re

from app.mock_data import BILLS, CONTACTS
from app.schemas import IntentRequest, IntentResult
from app.text_norm import fold, is_number_only, normalize, parse_amount, parse_amount_ex

# Confirm-stage matching runs on diacritic-preserving text: without diacritics
# "đúng" (yes), "đừng" (don't) and "dừng" (stop) all collapse to "dung".
_CANCEL = (
    # 'chưa' anywhere means "not yet" (chưa được) or a question tail (ok chưa?): never a confirm.
    'hủy', 'huỷ', 'không', 'chưa', 'chưa đúng', 'sai', 'thôi', 'bỏ qua', 'quay lại', 'sửa lại',
    'đừng', 'dừng', 'khoan', 'chờ đã', 'đợi đã', 'chờ chút', 'đợi chút', 'chờ', 'đợi',
)
_CONFIRM = (
    'đúng rồi', 'đúng', 'xác nhận', 'đồng ý', 'ok', 'oke', 'okay', 'chuyển đi', 'chuyển luôn',
    'được rồi', 'được', 'ừ', 'ừm', 'uk', 'vâng', 'dạ vâng',
)
# Typed input without diacritics: only unambiguous phrases (bare "dung" is never a confirm).
_CANCEL_ASCII = ('huy', 'khong', 'chua', 'chua dung', 'sai', 'thoi', 'bo qua', 'quay lai', 'sua lai', 'khoan', 'cho da', 'doi da')
_CONFIRM_ASCII = ('dung roi', 'xac nhan', 'dong y', 'ok', 'oke', 'chuyen di', 'chuyen luon', 'duoc roi', 'uk', 'vang')
_TOPUP_DENOMINATIONS = {10_000, 20_000, 30_000, 50_000, 100_000, 200_000, 300_000, 500_000}
_TOPUP_DEFAULT = 100_000


def _has_phrase(text: str, phrases: tuple[str, ...]) -> bool:
    return any(re.search(r'(?<!\w)' + re.escape(p) + r'(?!\w)', text) for p in phrases)


def _confirm_stage(raw: str) -> str | None:
    text = fold(raw)
    ascii_text = text.isascii()
    # Every cancel check (diacritic and ASCII) runs before any confirm check.
    if _has_phrase(text, _CANCEL) or (ascii_text and _has_phrase(text, _CANCEL_ASCII)):
        return 'cancel'
    if _has_phrase(text, _CONFIRM) or (ascii_text and _has_phrase(text, _CONFIRM_ASCII)):
        return 'confirm'
    return None


def parse_rules(req: IntentRequest) -> IntentResult:
    text = normalize(req.text)
    if req.stage == 'confirm':
        decision = _confirm_stage(req.text)
        if decision == 'cancel':
            return IntentResult(intent='cancel', reply='Bác đã hủy yêu cầu ạ.')
        if decision == 'confirm':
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
    # Unit-less number words count only when the whole utterance is a number.
    bare = is_number_only(req.text)

    for intent, phrases in (
        ('electric_bill', ('tien dien', 'hoa don dien', 'dong dien', 'evn')),
        ('water_bill', ('tien nuoc', 'hoa don nuoc', 'dong nuoc')),
    ):
        if any(phrase in text for phrase in phrases):
            # Bills always use the bill's own amount; spoken numbers (e.g. "tháng 12") are ignored.
            bill_amount = next(b['amount'] for b in BILLS if b['type'] == intent)
            return IntentResult(intent=intent, amount=bill_amount, reply='Bác vui lòng kiểm tra thông tin ạ.')
    if any(phrase in text for phrase in ('nap dien thoai', 'nap card', 'nap the', 'mua the', 'dien thoai')):
        value, has_unit = parse_amount_ex(text, bare=False)
        amount = value if has_unit and value in _TOPUP_DENOMINATIONS else _TOPUP_DEFAULT
        return IntentResult(intent='topup', amount=amount, reply='Bác vui lòng kiểm tra thông tin ạ.')

    amount = parse_amount(amount_text, bare=bare)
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