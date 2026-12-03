import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_INTENT } from '../data/mockData';
import type { ParsedIntent } from '../types/assistant';
import { ConfirmationCard } from './ConfirmationCard';

function render(intent: ParsedIntent = DEFAULT_INTENT, extra: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    createElement(ConfirmationCard, {
      intent,
      balance: 2_450_000,
      completedRecord: null,
      insufficientBalance: false,
      isListeningConfirm: false,
      isProcessing: false,
      statusMessage: 'Sẵn sàng',
      onConfirm: () => {},
      onReset: () => {},
      onReplayVoice: () => {},
      onToggleVoiceConfirm: () => {},
      ...extra,
    })
  );
}

describe('ConfirmationCard (Thanh toán an toàn)', () => {
  it('follows the MoMo safe-payment layout', () => {
    const markup = render();
    expect(markup).toContain('Thanh toán an toàn');
    expect(markup).toContain('Ưu đãi');
    expect(markup).toContain('Trả ngay');
    expect(markup).toContain('Phí giao dịch');
    expect(markup).toContain('Tổng tiền');
    expect(markup).toContain('Xác nhận');
  });

  it('puts a voice control next to the confirm action', () => {
    const markup = render();
    expect(markup).toContain('aria-label="Nói &quot;Đúng rồi&quot; để xác nhận"');
    expect(markup).toContain('Đúng rồi');
  });

  it('shows bill fields for electricity payments', () => {
    const markup = render({
      ...DEFAULT_INTENT,
      action: 'electric_bill',
      actionLabel: 'Thanh toán hóa đơn điện',
      recipientName: 'Điện lực EVN — Nhà mình',
      recipientPhoneOrCode: 'Mã KH: PE0400018294',
      amount: 685_000,
    });
    expect(markup).toContain('Mã khách hàng');
    expect(markup).toContain('PE0400018294');
    expect(markup).toContain('Tạm tính');
  });

  it('warns when the MoMo wallet balance is not enough', () => {
    const markup = render(DEFAULT_INTENT, { insufficientBalance: true });
    expect(markup).toContain('không đủ');
  });
});