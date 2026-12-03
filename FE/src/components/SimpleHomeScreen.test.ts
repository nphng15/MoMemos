import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SimpleHomeScreen } from './SimpleHomeScreen';

function render(extra: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    createElement(SimpleHomeScreen, {
      balance: 2_450_000,
      greetingName: 'Nguyễn Văn Hùng',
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
      onSwitchToFull: () => {},
      ...extra,
    })
  );
}

describe('SimpleHomeScreen (giao diện tối giản)', () => {
  it('lists the common actions in order: transfer, electricity, top-up, water', () => {
    const m = render();
    const order = ['Chuyển tiền', 'Tiền điện', 'Nạp tiền điện thoại', 'Tiền nước'].map((t) =>
      m.indexOf(t)
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('has one large labelled mic button and shows the balance', () => {
    const m = render();
    expect(m.match(/aria-label="Bấm để nói"/g)).toHaveLength(1);
    expect(m).toContain('2.450.000đ');
  });

  it('lets the user go back to the full MoMo home', () => {
    expect(render()).toContain('Giao diện đầy đủ');
  });

  it('shows the voice panel while listening', () => {
    const m = render({ isListening: true, showVoicePanel: true });
    expect(m).toContain('role="dialog"');
  });

  it('keeps the MoMo bottom navigation bar', () => {
    const m = render();
    for (const label of ['Ưu đãi', 'Mã QR MoMo', 'Giao dịch', 'Tôi']) expect(m).toContain(label);
  });
});
