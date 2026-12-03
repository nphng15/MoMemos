import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_INTENT } from '../data/mockData';
import { ConfirmationCard } from './ConfirmationCard';
import { PinSheet, isValidPin, nextPin } from './PinSheet';

describe('PinSheet (Nhập mã PIN xác thực)', () => {
  it('follows the MoMo PIN layout', () => {
    const m = renderToStaticMarkup(createElement(PinSheet, { onSubmit: () => true, onClose: () => {} }));
    expect(m).toContain('Nhập mã PIN xác thực');
    expect(m).toContain('Quên mã PIN?');
    expect(m.match(/data-pin-dot/g)).toHaveLength(6);
    expect(m).toContain('aria-label="Phím 0"');
    expect(m).toContain('aria-label="Xóa"');
    expect(m).toContain('aria-label="Đóng"');
    expect(m).not.toContain('aria-label="Phím 000"');
  });

  it('accepts only 000000 as the demo PIN', () => {
    expect(isValidPin('000000')).toBe(true);
    expect(isValidPin('123456')).toBe(false);
    expect(isValidPin('00000')).toBe(false);
  });

  it('builds the PIN up to 6 digits', () => {
    let pin = '';
    for (let i = 0; i < 8; i++) pin = nextPin(pin, '0');
    expect(pin).toBe('000000');
    expect(nextPin('12', 'back')).toBe('1');
  });
});

describe('ConfirmationCard while paying', () => {
  it('shows a spinner and blocks the confirm button', () => {
    const m = renderToStaticMarkup(
      createElement(ConfirmationCard, {
        intent: DEFAULT_INTENT, balance: 2_450_000, completedRecord: null, insufficientBalance: false,
        isPaying: true,
        onConfirm: () => {}, onReset: () => {},
      })
    );
    expect(m).toContain('aria-label="Đang thanh toán"');
    expect(m).toMatch(/<button[^>]*disabled=""[^>]*aria-busy="true"/);
  });
});