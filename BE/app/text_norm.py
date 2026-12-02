import re
import unicodedata


def normalize(text: str) -> str:
    text = unicodedata.normalize('NFD', text.lower())
    text = re.sub(r'[̀-ͯ]', '', text).replace('đ', 'd')
    return ' '.join(re.sub(r'[^a-z0-9\s.,]', ' ', text).split())


def fold(text: str) -> str:
    """Lowercase, NFC, punctuation stripped, diacritics kept (so đúng/đừng/dừng stay distinct)."""
    text = unicodedata.normalize('NFC', text.lower())
    return ' '.join(re.sub(r'[^\w\s]', ' ', text).split())


_DIGITS = dict(zip('mot hai ba bon tu nam lam sau bay tam chin'.split(), [1, 2, 3, 4, 4, 5, 5, 6, 7, 8, 9]))
# 'tu' (tư) and 'lam' (lăm) are digits only right after 'muoi' (hai mươi tư, mười lăm);
# otherwise they are 'từ' / 'làm'.
_AFTER_MUOI_ONLY = {'tu', 'lam'}
_UNITS = {'tram', 'nghin', 'ngan', 'trieu', 'cu', 'k', 'ruoi'}
_WORDS = set(_DIGITS) | {'muoi', 'chuc', 'linh', 'le'} | _UNITS
_MONEY_UNITS = ('trieu', 'tr', 'cu', 'ngan', 'nghin', 'k')
_FILLERS = {'a', 'nhe', 'nha', 'thoi', 'di', 'dong'}


def _group(words: list[str]) -> int:
    total = current = 0
    zero = False  # "không trăm" = 0 hundreds (not the implicit "trăm" = 100)
    for word in words:
        if word in _DIGITS:
            current = _DIGITS[word]
            zero = False
        elif word == 'khong':
            current, zero = 0, True
        elif word == 'tram':
            total += (0 if zero else (current or 1)) * 100
            current, zero = 0, False
        elif word in ('muoi', 'chuc'):
            total += (current or 1) * 10
            current = 0
    return total + current


def _is_number_word(tokens: list[str], i: int) -> bool:
    token = tokens[i]
    if token == 'khong':
        # "không" is digit 0 only in "không trăm" (một triệu không trăm năm mươi)
        # or as "linh" after "trăm" (một trăm không năm); otherwise it means "no".
        nxt = tokens[i + 1] if i + 1 < len(tokens) else ''
        return nxt == 'tram' or (i > 0 and tokens[i - 1] == 'tram' and nxt in _DIGITS)
    if token in _AFTER_MUOI_ONLY:
        return i > 0 and tokens[i - 1] == 'muoi'
    return token in _WORDS


def is_number_only(text: str) -> bool:
    """True when the utterance is just a spoken/written number (e.g. answering 'bao nhiêu tiền?')."""
    tokens = normalize(text).split()
    core = [t for t in tokens if t not in _FILLERS]
    if not core:
        return False
    return all(re.fullmatch(r'[\d.,]+', t) or _is_number_word(core, i) for i, t in enumerate(core))


def parse_amount_ex(text: str, bare: bool | None = None) -> tuple[int | None, bool]:
    """Return (amount, has_money_unit).

    Unit-less spoken number words ("năm", "ba") are accepted only when `bare` is true;
    by default `bare` is true when the whole utterance is just a number.
    """
    if bare is None:
        bare = is_number_only(text)
    text = normalize(text)
    half = re.search(r'\b(\d+)\s*(?:trieu|cu)\s*(\d)\b(?!\s*(?:nghin|ngan|k|trieu|cu)\b)', text)
    if half:
        return int(half[1]) * 1_000_000 + int(half[2]) * 100_000, True
    number_re = r'(?<![\d.,])(\d{1,3}(?:([.,])\d{3})(?:\2\d{3})*|\d+(?:[.,]\d+)?)(?![\d])\s*(trieu|tr|cu|ngan|nghin|k|dong|d|vnd)?\b'
    for number in re.finditer(number_re, text):
        raw, sep, unit = number[1], number[2], number[3] or ''
        if re.fullmatch(r'0\d{8,}', raw):  # phone number
            continue
        if sep:  # thousands-separated: 1.500.000 / 1,500,000
            value = int(re.sub(r'[.,]', '', raw))
            if unit in _MONEY_UNITS:  # "1.500 nghìn"
                value *= 1_000_000 if unit in ('trieu', 'tr', 'cu') else 1_000
            if value > 0:
                return value, True
            continue
        if unit in _MONEY_UNITS:
            value = float(raw.replace(',', '.')) * (1_000_000 if unit in ('trieu', 'tr', 'cu') else 1_000)
            if value > 0:
                value = int(value + 0.5)
                if re.match(r'\s*ruoi\b', text[number.end():]):
                    value += 500_000 if unit in ('trieu', 'tr', 'cu') else 500
                return value, True
        digits = int(raw.replace('.', '').replace(',', ''))
        has_unit = unit in ('d', 'dong', 'vnd')
        if digits >= 1000:
            return digits, has_unit
        if 0 < digits < 1000 and unit in ('', 'd', 'dong', 'vnd'):
            return digits * 1000, has_unit
    tokens = re.findall(r'\b[a-z]+\b', text)
    start = 0
    while start < len(tokens):
        if not (_is_number_word(tokens, start) and (tokens[start] in _DIGITS or tokens[start] == 'muoi')):
            start += 1
            continue
        end = start
        while end < len(tokens) and _is_number_word(tokens, end):
            end += 1
        words = tokens[start:end]
        start = end
        has_unit = any(w in _UNITS for w in words)
        if not has_unit and not bare:
            continue
        total = 0
        group: list[str] = []
        last_unit = 0
        for word in words:
            if word in ('trieu', 'cu', 'nghin', 'ngan', 'k'):
                last_unit = 1_000_000 if word in ('trieu', 'cu') else 1000
                total += _group(group) * last_unit
                group = []
            elif word == 'ruoi':
                total += last_unit // 2
            else:
                group.append(word)
        remaining = _group(group)
        if total and last_unit == 1_000_000 and len(group) == 1 and group[0] in _DIGITS:
            total += _DIGITS[group[0]] * 100_000  # "một triệu hai" = 1.200.000
        elif total and last_unit == 1_000_000:
            total += remaining * 1000  # "một triệu năm trăm" = 1.500.000
        else:
            total += remaining if total else remaining * 1000
        if total:
            return total, has_unit
    return None, False


def parse_amount(text: str, bare: bool | None = None) -> int | None:
    return parse_amount_ex(text, bare)[0]