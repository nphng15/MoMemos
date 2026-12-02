import json
from pathlib import Path

import pytest
from app.text_norm import parse_amount
from app.nlu_rules import parse_rules
from app.schemas import IntentRequest, Pending

@pytest.mark.parametrize("text,expected", [
    ("năm trăm nghìn", 500_000), ("năm trăm ngàn", 500_000), ("500k", 500_000),
    ("500 nghìn", 500_000), ("hai trăm năm mươi nghìn", 250_000),
    ("một triệu rưỡi", 1_500_000), ("một triệu hai", 1_200_000), ("1,5 triệu", 1_500_000),
    ("hai triệu", 2_000_000), ("một trăm nghìn", 100_000), ("mười lăm nghìn", 15_000),
    ("ba mươi nghìn", 30_000), ("500.000", 500_000), ("chuyển cho kiên", None),
])
def test_parse_amount(text, expected):
    assert parse_amount(text) == expected

def r(text, stage="home", pending=None):
    return parse_rules(IntentRequest(text=text, stage=stage, pending=pending))

def test_transfer_full_asr_style():
    res = r("chuyển cho con trai kiên năm trăm nghìn")
    assert (res.intent, res.recipient_id, res.amount, res.missing) == ("transfer", "contact-kien", 500_000, [])

def test_transfer_alias_ut():
    assert r("gửi thằng út hai trăm k").recipient_id == "contact-ut"

def test_transfer_missing_amount_has_reply():
    res = r("chuyển tiền cho bà xã")
    assert res.intent == "transfer" and res.missing == ["amount"] and "bao nhiêu" in res.reply

def test_transfer_missing_recipient():
    res = r("chuyển ba trăm nghìn")
    assert res.missing == ["recipient"] and res.amount == 300_000

def test_pending_merge_amount():
    res = r("năm trăm nghìn", pending=Pending(recipient_id="contact-kien"))
    assert (res.intent, res.recipient_id, res.amount, res.missing) == ("transfer", "contact-kien", 500_000, [])

def test_pending_merge_recipient():
    res = r("cho cháu vy", pending=Pending(amount=200_000))
    assert (res.recipient_id, res.amount, res.missing) == ("contact-vy", 200_000, [])

def test_bills_and_topup():
    assert r("đóng tiền điện tháng này giúp bác").intent == "electric_bill"
    assert r("trả tiền nước").intent == "water_bill"
    res = r("nạp điện thoại một trăm nghìn")
    assert res.intent == "topup" and res.amount == 100_000

@pytest.mark.parametrize("text", ["đúng rồi", "xác nhận", "đồng ý", "ok chuyển đi", "được rồi"])
def test_confirm(text):
    assert r(text, stage="confirm").intent == "confirm"

@pytest.mark.parametrize("text", ["huỷ", "hủy đi", "không đúng", "không phải", "chưa đúng", "thôi", "sai rồi"])
def test_cancel_wins_over_confirm(text):
    assert r(text, stage="confirm").intent == "cancel"

def test_unknown():
    res = r("hôm nay trời đẹp quá")
    assert res.intent == "unknown" and res.reply


def test_spoken_single_digit_shorthand():
    # Unit-less spoken number words count only when the whole utterance is a number
    # (answering "bao nhiêu tiền?" with a pending recipient).
    assert parse_amount("một") == 1000
    assert r("một", pending=Pending(recipient_id="contact-lan")).amount == 1000
    res = r("chuyển cho bà xã một")
    assert res.amount is None and res.missing == ["amount"]


# --- Fix round 1 regressions ---

@pytest.mark.parametrize("text", [
    "đừng chuyển", "dừng lại", "đừng", "khoan đã", "chờ đã", "đợi đã", "khoan", "hủy", "huỷ",
    "hủy", "huỷ",  # NFD forms of hủy / huỷ
])
def test_stop_words_cancel_in_confirm(text):
    assert r(text, stage="confirm").intent == "cancel"


@pytest.mark.parametrize("text", ["đúng", "ừ", "vâng", "ok", "được", "chuyển luôn"])
def test_confirm_short_forms(text):
    assert r(text, stage="confirm").intent == "confirm"


def test_confirm_needs_word_boundary():
    # "dung" inside another word must not confirm; falls through to home handling.
    assert r("dũng cảm lên", stage="confirm").intent != "confirm"


@pytest.mark.parametrize("text,recipient", [
    ("chuyển từ tài khoản cho kiên", "contact-kien"),
    ("năm nay chuyển cho kiên", "contact-kien"),
    ("chuyển cho bà lan", "contact-lan"),
])
def test_number_words_in_sentence_are_not_amount(text, recipient):
    res = r(text)
    assert (res.intent, res.recipient_id, res.amount, res.missing) == ("transfer", recipient, None, ["amount"])


@pytest.mark.parametrize("text,expected", [
    ("chuyển từ tài khoản", None), ("năm nay", None), ("bà lan", None),
    ("hai mươi tư nghìn", 24_000), ("năm nay chuyển hai trăm nghìn", 200_000),
    ("1.500.000", 1_500_000), ("2.000.000 đồng", 2_000_000), ("1,500,000", 1_500_000),
    ("một triệu năm trăm", 1_500_000), ("một triệu hai trăm", 1_200_000),
    ("một triệu năm trăm nghìn", 1_500_000),
])
def test_parse_amount_round1(text, expected):
    assert parse_amount(text) == expected


@pytest.mark.parametrize("text,intent,bill", [
    ("đóng tiền điện tháng mười hai", "electric_bill", 685_000),
    ("đóng tiền điện tháng 12", "electric_bill", 685_000),
    ("đóng tiền điện năm trăm nghìn", "electric_bill", 685_000),
    ("trả tiền nước tháng 12", "water_bill", 142_000),
])
def test_bill_amount_always_from_bill(text, intent, bill):
    res = r(text)
    assert (res.intent, res.amount) == (intent, bill)


@pytest.mark.parametrize("text,expected", [
    ("nạp điện thoại cho số 0912345678", 100_000),
    ("nạp điện thoại năm mươi nghìn", 50_000),
    ("nạp điện thoại 200k", 200_000),
    ("nạp điện thoại 12", 100_000),
    ("nạp điện thoại bảy nghìn", 100_000),
])
def test_topup_amount_requires_unit_and_denomination(text, expected):
    res = r(text)
    assert (res.intent, res.amount) == ("topup", expected)

@pytest.mark.parametrize("text", ["chưa được", "chưa", "ok chưa", "được chưa", "xong chưa", "chua duoc", "ok chua"])
def test_chua_is_never_confirm(text):
    # "chưa được" = not OK yet; "ok chưa" = a question. Both must cancel, never confirm.
    assert r(text, stage="confirm").intent == "cancel"

# --- Final review I1: deferral / edit utterances must never confirm ---

_CONFIRM_CASES = json.loads((Path(__file__).parent / 'fixtures' / 'confirm_cases.json').read_text(encoding='utf-8'))['cases']


@pytest.mark.parametrize('case', _CONFIRM_CASES, ids=lambda c: c['text'])
def test_shared_confirm_fixture(case):
    # Same fixture is read by FE vitest (commandParser.test.ts) so BE and FE cannot drift.
    got = r(case['text'], stage='confirm').intent
    assert (got == 'confirm') == (case['expected'] == 'confirm'), got


@pytest.mark.parametrize('text', [
    'được thì để sau', 'ừ để tí nữa', 'vâng mai chuyển', 'ok nhưng đổi thành 200k', 'ok để mai',
    'vâng nhầm rồi', 'ừ từ từ', 'ừ nghĩ đã', 'ok nhầm người', 'để tôi xem lại cái đã', 'ừ lát nữa',
])
def test_deferral_and_edit_cancel_in_confirm(text):
    assert r(text, stage='confirm').intent == 'cancel'


def test_confirm_with_new_request_becomes_new_transfer():
    res = r('ừ chuyển cho kiên 300 ngàn', stage='confirm')
    assert (res.intent, res.recipient_id, res.amount, res.missing) == ('transfer', 'contact-kien', 300_000, [])


def test_edit_amount_keeps_pending_recipient():
    res = r('ok nhưng đổi thành 200k', stage='confirm', pending=Pending(recipient_id='contact-kien', amount=500_000))
    assert (res.intent, res.recipient_id, res.amount, res.missing) == ('transfer', 'contact-kien', 200_000, [])
    res = r('đổi thành 200 nghìn', stage='confirm', pending=Pending(recipient_id='contact-kien', amount=500_000))
    assert (res.intent, res.recipient_id, res.amount) == ('transfer', 'contact-kien', 200_000)


def test_confirm_stage_chatter_with_pending_is_not_a_new_card():
    # Without a recipient or amount in the utterance, the pending card must not be re-issued.
    res = r('ok hay đấy', stage='confirm', pending=Pending(recipient_id='contact-kien', amount=500_000))
    assert res.intent == 'unknown'


# --- Final review I5: "không" as digit 0 in spoken amounts ---

@pytest.mark.parametrize('text,expected', [
    ('một triệu không trăm năm mươi nghìn', 1_050_000),
    ('hai triệu không trăm linh năm nghìn', 2_005_000),
    ('một trăm không năm nghìn', 105_000),
    ('một trăm linh năm nghìn', 105_000),
    ('một triệu không trăm nghìn', 1_000_000),
])
def test_parse_amount_khong_as_zero(text, expected):
    assert parse_amount(text) == expected


def test_khong_alone_is_not_a_number():
    assert parse_amount('không') is None
    assert parse_amount('không chuyển nữa') is None
    res = r('chuyển cho kiên một triệu không trăm năm mươi nghìn')
    assert (res.recipient_id, res.amount) == ('contact-kien', 1_050_000)
