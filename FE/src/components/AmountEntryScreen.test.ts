import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MOCK_CONTACTS } from '../data/mockData';
import { AmountEntryScreen, applyKey } from './AmountEntryScreen';

const kien = MOCK_CONTACTS[0];

function render(extra: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    createElement(AmountEntryScreen, {
      recipient: kien,
      senderName: 'Nguyễn Văn Hùng',
      voiceEnabled: true,
      onToggleVoice: () => {},
      isListening: false,
      isStarting: false,
      isProcessing: false,
      speechRecognitionSupported: true,
      statusMessage: 'Sẵn sàng',
      speechError: null,
      showVoicePanel: false,
      onStartListening: () => {},
      onStopListening: () => {},
      onDismissVoice: () => {},
      onCommand: () => {},
      onBack: () => {},
      onSubmit: () => {},
      onSpeakAmount: () => {},
      ...extra,
    })
  );
}

describe('AmountEntryScreen (nhập số tiền)', () => {
  it('follows the MoMo amount layout', () => {
    const m = render();
    for (const text of ['Đến ví MoMo', 'Con trai Kiên', 'Chưa ghi nhận báo cáo lừa đảo', 'Số tiền chuyển', 'Lời nhắn', 'Tiếp tục']) {
      expect(m).toContain(text);
    }
  });

  it('has quick amounts, a number pad and a voice button', () => {
    const m = render();
    for (const text of ['100.000', '200.000', '500.000']) expect(m).toContain(text);
    for (const key of ['1', '5', '9', '000']) expect(m).toContain(`aria-label="Phím ${key}"`);
    expect(m).toContain('aria-label="Xóa"');
    expect(m).toContain('aria-label="Nói số tiền"');
  });

  it('disables Tiếp tục while the amount is 0', () => {
    expect(render()).toMatch(/<button[^>]*disabled=""[^>]*>[^<]*(<[^>]*>[^<]*)*Tiếp tục/);
  });
});

describe('applyKey', () => {
  it('builds the amount from keys', () => {
    let v = 0;
    for (const k of ['2', '5', '000']) v = applyKey(v, k);
    expect(v).toBe(25_000);
    expect(applyKey(v, 'back')).toBe(2_500);
    expect(applyKey(0, '000')).toBe(0);
  });

  it('caps the amount at 999.999.999', () => {
    expect(applyKey(999_999_999, '9')).toBe(999_999_999);
  });
});