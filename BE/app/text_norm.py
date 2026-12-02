import re
import unicodedata


def normalize(text: str) -> str:
    text = unicodedata.normalize('NFD', text.lower())
    text = re.sub(r'[\u0300-\u036f]', '', text).replace('đ', 'd')
    return ' '.join(re.sub(r'[^a-z0-9\s.,]', ' ', text).split())


_DIGITS = dict(zip('mot hai ba bon tu nam lam sau bay tam chin'.split(), [1, 2, 3, 4, 4, 5, 5, 6, 7, 8, 9]))
_WORDS = set(_DIGITS) | {'muoi', 'chuc', 'linh', 'le', 'tram', 'nghin', 'ngan', 'trieu', 'cu', 'k', 'ruoi'}


def _group(words: list[str]) -> int:
    total = current = 0
    for word in words:
        if word in _DIGITS:
            current = _DIGITS[word]
        elif word == 'tram':
            total += (current or 1) * 100
            current = 0
        elif word in ('muoi', 'chuc'):
            total += (current or 1) * 10
            current = 0
    return total + current


def parse_amount(text: str) -> int | None:
    text = normalize(text)
    half = re.search(r'\b(\d+)\s*(?:trieu|cu)\s*(\d)\b(?!\s*(?:nghin|ngan|k|trieu|cu)\b)', text)
    if half:
        return int(half[1]) * 1_000_000 + int(half[2]) * 100_000
    number = re.search(r'\b(\d+(?:[.,]\d+)?)\s*(trieu|tr|cu|ngan|nghin|k|dong|d|vnd)?\b', text)
    if number:
        raw, unit = number[1], number[2] or ''
        if unit in ('trieu', 'tr', 'cu', 'ngan', 'nghin', 'k'):
            value = float(raw.replace(',', '.')) * (1_000_000 if unit in ('trieu', 'tr', 'cu') else 1_000)
            if value > 0:
                value = int(value + 0.5)
                if re.match(r'\s*ruoi\b', text[number.end():]):
                    value += 500_000 if unit in ('trieu', 'tr', 'cu') else 500
                return value
        digits = int(raw.replace('.', '').replace(',', ''))
        if digits >= 1000:
            return digits
        if 0 < digits < 1000 and unit in ('', 'd', 'dong', 'vnd'):
            return digits * 1000
    tokens = re.findall(r'\b[a-z]+\b', text)
    for start, token in enumerate(tokens):
        if token not in _DIGITS and token != 'muoi':
            continue
        end = start
        while end < len(tokens) and tokens[end] in _WORDS:
            end += 1
        words = tokens[start:end]
        total = 0
        group = []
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
        if total and last_unit == 1_000_000 and len(group) == 1 and group[0] in _DIGITS:
            total += _DIGITS[group[0]] * 100_000
        else:
            remaining = _group(group)
            total += remaining if total else remaining * 1000
        if total:
            return total
    return None
