import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HomeScreen } from './HomeScreen';

function render(extra: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    createElement(HomeScreen, {
      balance: 2_450_000,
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
      ...extra,
    })
  );
}

describe('HomeScreen (trang chủ MoMo)', () => {
  it('follows the MoMo home layout', () => {
    const m = render();
    for (const text of ['Nạp/Rút', 'Nhận tiền', 'QR Thanh toán', 'Ví tiện ích', 'Trung Tâm Tài Chính của bạn', 'Thanh toán hóa đơn', 'MoMo đề xuất', 'Mã QR MoMo', 'Giao dịch']) {
      expect(m).toContain(text);
    }
    expect(m).toContain('2.450.000đ');
  });

  it('puts the mic in the search bar', () => {
    const m = render();
    expect(m).toContain('aria-label="Bấm để nói"');
    expect(m).not.toContain('role="dialog"');
  });

  it('shows the voice panel while listening', () => {
    const m = render({ isListening: true, showVoicePanel: true });
    expect(m).toContain('role="dialog"');
    expect(m).toContain('aria-label="Bấm để dừng"');
  });

  it('shows the live transcript in large text while listening', () => {
    const m = render({ isListening: true, showVoicePanel: true, liveTranscript: 'chuyển cho Kiên năm trăm' });
    expect(m).toContain('chuyển cho Kiên năm trăm');
    expect(m).toContain('aria-live="polite"');
  });
});
