import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TransferScreen } from './TransferScreen';

function render(extra: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    createElement(TransferScreen, {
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
      onSpeakAmountFor: () => {},
      ...extra,
    })
  );
}

describe('TransferScreen (Chuyển tiền)', () => {
  it('follows the MoMo transfer layout', () => {
    const m = render();
    for (const text of ['Chuyển tiền', 'Nhập SĐT/STK tại đây', 'Chuyển tiền đến', 'Ví MoMo khác', 'Ngân hàng', 'Chọn chuyển nhanh']) {
      expect(m).toContain(text);
    }
  });

  it('shows a separate family section before the other lists', () => {
    const m = render();
    const family = m.indexOf('Gia đình');
    expect(family).toBeGreaterThan(-1);
    expect(family).toBeLessThan(m.indexOf('Chuyển tiền đến'));
    expect(m).toContain('Con trai Kiên');
    expect(m).toContain('Bà xã Lan');
  });

  it('asks for the amount with big buttons after a family member is picked', () => {
    const m = render({ initialRecipientId: 'contact-kien' });
    expect(m).toContain('role="dialog"');
    expect(m).toContain('500.000đ');
    expect(m).toContain('1.000.000đ');
    expect(m).toContain('Nói số tiền');
  });
});