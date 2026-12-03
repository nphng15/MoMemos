import { describe, expect, it } from 'vitest';
import type { IntentResult } from '../api/assistantApi';
import { CONFIRM_STAGE_HINT, mapIntentResult, pendingFromIntent } from './intentMapper';

function res(partial: Partial<IntentResult>): IntentResult {
  return {
    intent: 'unknown',
    recipient_id: null,
    amount: null,
    missing: [],
    reply: '',
    source: 'gemini',
    ...partial,
  };
}

describe('mapIntentResult', () => {
  it('transfer đủ thông tin → ParsedIntent', () => {
    const o = mapIntentResult(
      { intent: 'transfer', recipient_id: 'contact-kien', amount: 500000, missing: [], reply: '', source: 'gemini' },
      'x'
    );
    expect(o).toMatchObject({
      ok: true,
      intent: {
        action: 'transfer',
        actionLabel: 'Chuyển tiền qua danh bạ',
        recipientName: 'Con trai Kiên',
        recipientSubLabel: 'Con trai',
        recipientPhoneOrCode: '0908 ••• 412',
        amount: 500000,
        note: 'Chuyển tiền cho con trai',
        rawCommand: 'x',
        confidence: 'high',
      },
    });
  });

  it('electric không có amount → số tiền hoá đơn 685000', () => {
    const o = mapIntentResult(res({ intent: 'electric_bill' }), 'đóng tiền điện');
    expect(o).toMatchObject({
      ok: true,
      intent: {
        action: 'electric_bill',
        actionLabel: 'Thanh toán hóa đơn điện',
        recipientName: 'Điện lực EVN — Nhà mình',
        recipientPhoneOrCode: 'Mã KH: PE0400018294',
        amount: 685000,
        note: 'Thanh toán hóa đơn điện Tháng 12/2026',
      },
    });
  });

  it('water không có amount → số tiền hoá đơn 142000', () => {
    const o = mapIntentResult(res({ intent: 'water_bill' }), 'đóng tiền nước');
    expect(o).toMatchObject({ ok: true, intent: { action: 'water_bill', amount: 142000 } });
  });

  it('topup không có amount → 100000', () => {
    const o = mapIntentResult(res({ intent: 'topup' }), 'nạp điện thoại');
    expect(o).toMatchObject({
      ok: true,
      intent: {
        action: 'topup',
        actionLabel: 'Nạp tiền điện thoại',
        recipientName: 'Số của tôi (Viettel)',
        recipientPhoneOrCode: '0912 ••• 889',
        amount: 100000,
      },
    });
  });

  it('topup có amount → dùng amount', () => {
    const o = mapIntentResult(res({ intent: 'topup', amount: 50000 }), 'nạp 50k');
    expect(o).toMatchObject({ ok: true, intent: { amount: 50000 } });
  });

  it('missing amount → ParseFailure missing_amount với partialRecipient Kiên và message = reply', () => {
    const o = mapIntentResult(
      res({ intent: 'transfer', recipient_id: 'contact-kien', missing: ['amount'], reply: 'Bác muốn chuyển bao nhiêu ạ?' }),
      'chuyển cho Kiên'
    );
    expect(o).toMatchObject({
      ok: false,
      reason: 'missing_amount',
      message: 'Bác muốn chuyển bao nhiêu ạ?',
      rawCommand: 'chuyển cho Kiên',
      partialRecipient: { id: 'contact-kien', name: 'Con trai Kiên' },
    });
  });

  it('missing recipient → ParseFailure missing_recipient với partialAmount', () => {
    const o = mapIntentResult(
      res({ intent: 'transfer', amount: 200000, missing: ['recipient'], reply: 'Chuyển cho ai ạ?' }),
      'chuyển 200k'
    );
    expect(o).toMatchObject({
      ok: false,
      reason: 'missing_recipient',
      message: 'Chuyển cho ai ạ?',
      partialAmount: 200000,
    });
  });

  it('transfer với recipient_id không có trong danh bạ → missing_recipient', () => {
    const o = mapIntentResult(res({ intent: 'transfer', recipient_id: 'contact-ghost', amount: 1000 }), 'x');
    expect(o).toMatchObject({ ok: false, reason: 'missing_recipient' });
  });

  it('transfer thiếu amount mà BE không ghi missing → vẫn missing_amount', () => {
    const o = mapIntentResult(res({ intent: 'transfer', recipient_id: 'contact-ut' }), 'gửi Út');
    expect(o).toMatchObject({ ok: false, reason: 'missing_amount', partialRecipient: { id: 'contact-ut' } });
  });

  it('confirm/cancel → {ok:"confirm"}/{ok:"cancel"}', () => {
    expect(mapIntentResult(res({ intent: 'confirm' }), 'đúng rồi')).toEqual({ ok: 'confirm' });
    expect(mapIntentResult(res({ intent: 'cancel' }), 'huỷ')).toEqual({ ok: 'cancel' });
  });

  it('BE nói confirm nhưng câu gốc là từ chối → cancel (an toàn)', () => {
    expect(mapIntentResult(res({ intent: 'confirm' }), 'đừng chuyển')).toEqual({ ok: 'cancel' });
    expect(mapIntentResult(res({ intent: 'confirm' }), 'dừng lại')).toEqual({ ok: 'cancel' });
  });

  it('BE confirm nhưng câu còn nội dung khác → không confirm, giữ thẻ + gợi ý', () => {
    const o = mapIntentResult(res({ intent: 'confirm' }), 'ừ chuyển cho Kiên 300 ngàn');
    expect(o).toMatchObject({ ok: false, reason: 'unknown_intent', message: CONFIRM_STAGE_HINT });
  });

  it.each(['đúng là Kiên nhưng 300 ngàn', 'ok nhưng đổi thành 300 ngàn', 'ok để mai', 'vâng nhầm rồi'])(
    'BE confirm nhưng câu "%s" là sửa/hoãn → huỷ (không bao giờ confirm)',
    (t) => {
      expect(mapIntentResult(res({ intent: 'confirm' }), t)).toEqual({ ok: 'cancel' });
    }
  );

  it.each(['được', 'đúng rồi con', 'ok chuyển luôn đi', 'xác nhận'])('BE confirm + câu xác nhận thuần "%s" → confirm', (t) => {
    expect(mapIntentResult(res({ intent: 'confirm' }), t)).toEqual({ ok: 'confirm' });
  });

  it('unknown → unknown_intent', () => {
    const o = mapIntentResult(res({ intent: 'unknown', reply: 'Bác nói lại giúp con nhé.' }), 'abc');
    expect(o).toMatchObject({ ok: false, reason: 'unknown_intent', message: 'Bác nói lại giúp con nhé.', rawCommand: 'abc' });
  });

  it('unknown không có reply → message mặc định không rỗng', () => {
    const o = mapIntentResult(res({ intent: 'unknown' }), 'abc');
    expect(o).toMatchObject({ ok: false, reason: 'unknown_intent' });
    expect((o as { message: string }).message.length).toBeGreaterThan(0);
  });
});

describe('pendingFromIntent (sửa trên thẻ xác nhận)', () => {
  const base = {
    actionLabel: 'x', recipientSubLabel: '', recipientPhoneOrCode: '', rawCommand: '', confidence: 'high' as const,
  };

  it('thẻ chuyển tiền → giữ người nhận + số tiền để "đổi thành 200k" vẫn cho Kiên', () => {
    expect(pendingFromIntent({ ...base, action: 'transfer', recipientName: 'Con trai Kiên', amount: 500_000 })).toEqual({
      recipient_id: 'contact-kien',
      amount: 500_000,
    });
  });

  it('hoá đơn / nạp tiền hoặc người nhận lạ → không có pending', () => {
    expect(pendingFromIntent({ ...base, action: 'electric_bill', recipientName: 'EVN', amount: 685_000 })).toBeNull();
    expect(pendingFromIntent({ ...base, action: 'transfer', recipientName: 'Ai đó', amount: 1 })).toBeNull();
  });
});
