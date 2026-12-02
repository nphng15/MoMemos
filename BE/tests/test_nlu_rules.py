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
    assert parse_amount("một") == 1000
    assert r("chuyển cho bà xã một").amount == 1000
