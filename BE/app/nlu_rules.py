import re

from app.mock_data import BILLS, CONTACTS
from app.schemas import IntentRequest, IntentResult
from app.text_norm import fold, is_number_only, normalize, parse_amount, parse_amount_ex

# Confirm-stage matching runs on diacritic-preserving text: without diacritics
# "đúng" (yes), "đừng" (don't) and "dừng" (stop) all collapse to "dung".
# Word lists mirror FE/src/utils/commandParser.ts; BE/tests/fixtures/confirm_cases.json
# is checked by both test suites so the two layers cannot drift.
_CANCEL = (
    # 'chưa' anywhere means "not yet" (chưa được) or a question tail (ok chưa?): never a confirm.
    'hủy', 'huỷ', 'không', 'không phải', 'không đúng', 'chưa', 'chưa đúng', 'sai', 'thôi', 'bỏ qua',
    'quay lại', 'sửa lại', 'làm lại', 'xem lại', 'đừng', 'dừng', 'khoan', 'chờ đã', 'đợi đã', 'chờ chút',
    'đợi chút', 'chờ', 'đợi',
    # Deferral: "ừ để mai", "vâng để sau", "ok tí nữa" are not a "yes, now".
    'để sau', 'để mai', 'mai', 'tí nữa', 'lát nữa', 'chút nữa', 'từ từ', 'nghĩ đã', 'nhầm',
    # Edit: "ok nhưng đổi thành 200k" changes the card (see _EDIT).
    'nhưng', 'đổi',
)
# Edit words: if the rest of the utterance is a complete new request, it becomes a new card.
_EDIT = ('nhưng', 'đổi')
_CONFIRM = (
    'đúng rồi', 'đúng', 'xác nhận', 'đồng ý', 'ok', 'oke', 'okay', 'chuyển đi', 'chuyển luôn',
    'được rồi', 'được', 'ừ', 'ừm', 'uk', 'vâng', 'dạ vâng',
)
# Words allowed around a confirm phrase ("Đúng rồi con ạ", "Ok chuyển luôn đi").
_CONFIRM_FILLERS = frozenset((
    'rồi', 'ạ', 'à', 'nhé', 'nha', 'nhá', 'đi', 'luôn', 'vậy', 'thế', 'đó', 'ấy', 'con', 'cháu', 'bác',
    'em', 'anh', 'chị', 'mình', 'tôi', 'là', 'dạ', 'giúp', 'hộ', 'cho', 'momo',
))
# Typed input without diacritics: only unambiguous phrases (bare "dung"/"dung roi" is never a confirm).
_CANCEL_ASCII = (
    'huy', 'khong', 'chua', 'sai', 'khoan', 'thoi', 'sua lai', 'quay lai', 'bo qua', 'lam lai', 'xem lai',
    'dung lai', 'cho da', 'doi da', 'cho chut', 'doi chut',
    'de sau', 'de mai', 'mai', 'ti nua', 'lat nua', 'chut nua', 'tu tu', 'nghi da', 'nham', 'nhung', 'doi',
)
_CONFIRM_ASCII = ('xac nhan', 'dong y', 'ok', 'oke', 'okay', 'chuyen di', 'chuyen luon', 'duoc roi', 'uk', 'vang')
_CONFIRM_FILLERS_ASCII = frozenset((
    'roi', 'a', 'nhe', 'nha', 'di', 'luon', 'vay', 'the', 'do', 'ay', 'con', 'chau', 'bac', 'em', 'anh',
    'chi', 'minh', 'toi', 'la', 'da', 'giup', 'ho', 'cho', 'momo',
))
CONFIRM_UNCLEAR_REPLY = 'Bác nói "Đúng rồi" để chuyển, hoặc nói "Hủy" để dừng lại nhé.'
_TOPUP_DENOMINATIONS = {10_000, 20_000, 30_000, 50_000, 100_000, 200_000, 300_000, 500_000}
_TOPUP_DEFAULT = 100_000


def _has_phrase(text: str, phrases: tuple[str, ...]) -> bool:
    return any(re.search(r'(?<!\w)' + re.escape(p) + r'(?!\w)', text) for p in phrases)


def _only_confirmation(tokens: list[str], phrases: tuple[str, ...], fillers: frozenset[str]) -> bool:
    """True when the tokens are confirm phrases plus filler words only (port of FE isOnlyConfirmation)."""
    ordered = sorted((p.split() for p in phrases), key=len, reverse=True)
    i, matched = 0, False
    while i < len(tokens):
        phrase = next((p for p in ordered if tokens[i:i + len(p)] == p), None)
        if phrase:
            matched = True
            i += len(phrase)
            continue
        if tokens[i] not in fillers:
            return False
        i += 1
    return matched


def _is_cancel(raw: str) -> bool:
    # ASCII forms are checked on every input (like the FE): all ASCII cancel words are safe to over-match.
    return _has_phrase(fold(raw), _CANCEL) or _has_phrase(normalize(raw).replace('.', ' ').replace(',', ' '), _CANCEL_ASCII)


def _confirm_stage(raw: str) -> str | None:
    """'cancel', 'confirm' (pure confirmation only) or None (anything else: parse as a new request)."""
    if _is_cancel(raw):
        return 'cancel'
    accented = fold(raw).split()
    ascii_tokens = normalize(raw).replace('.', ' ').replace(',', ' ').split()
    if _only_confirmation(accented, _CONFIRM, _CONFIRM_FILLERS) or _only_confirmation(
        ascii_tokens, _CONFIRM_ASCII, _CONFIRM_FILLERS_ASCII
    ):
        return 'confirm'
    return None


def _strip_cancel_except_edit(raw: str) -> bool:
    """True when the only cancel words present are edit words ("nhưng", "đổi")."""
    text = fold(raw)
    for phrase in _EDIT:
        text = re.sub(r'(?<!\w)' + re.escape(phrase) + r'(?!\w)', ' ', text)
    return not _is_cancel(text)


def parse_rules(req: IntentRequest) -> IntentResult:
    text = normalize(req.text)
    if req.stage == 'confirm':
        decision = _confirm_stage(req.text)
        if decision == 'confirm':
            return IntentResult(intent='confirm', reply='Bác đã xác nhận ạ.')
        cancel = IntentResult(intent='cancel', reply='Bác đã hủy yêu cầu ạ.')
        if decision == 'cancel' and not _strip_cancel_except_edit(req.text):
            return cancel
        # Not a pure "yes": parse as a new request (a new card always needs a fresh confirmation).
        new = _parse_request(req, text)
        if decision == 'cancel':
            # "ok nhưng đổi thành 200k": an edit that yields a complete card replaces the old one.
            return new if new.intent != 'unknown' and not new.missing else cancel
        return new
    return _parse_request(req, text)


def _parse_request(req: IntentRequest, text: str) -> IntentResult:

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
    if req.stage == 'confirm' and contact is None and amount is None:
        # Chatter at the confirm card must not re-issue the pending card.
        return IntentResult(intent='unknown', reply=CONFIRM_UNCLEAR_REPLY)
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