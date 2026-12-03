import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_INTENT } from '../data/mockData';
import type { TransactionRecord } from '../types/assistant';
import { SuccessScreen } from './SuccessScreen';

const record: TransactionRecord = {
  id: 'MM123456',
  intent: DEFAULT_INTENT,
  completedAt: '20:55 • 3/12/2026',
  newBalance: 1_950_000,
};

function render(r: TransactionRecord = record) {
  return renderToStaticMarkup(
    createElement(SuccessScreen, {
      record: r,
      senderName: 'Nguyễn Văn Hùng',
      onHome: () => {},
      onTransferMore: () => {},
      onReplay: () => {},
    })
  );
}

describe('SuccessScreen (Giao dịch thành công)', () => {
  it('follows the MoMo result layout', () => {
    const m = render();
    for (const text of ['Giao dịch thành công', '500.000', 'Mã giao dịch', '#MM123456', 'Từ', 'Tới', 'Con trai Kiên', 'Lưu mẫu', 'Chuyển thêm']) {
      expect(m).toContain(text);
    }
  });

  it('shows the remaining wallet balance and a replay button', () => {
    const m = render();
    expect(m).toContain('1.950.000đ');
    expect(m).toContain('aria-label="Nghe lại kết quả giao dịch"');
    expect(m).toContain('aria-label="Về trang chủ"');
  });

  it('does not offer "Chuyển thêm" for bill payments', () => {
    const m = render({
      ...record,
      intent: { ...DEFAULT_INTENT, action: 'electric_bill', recipientName: 'Điện lực EVN — Nhà mình', recipientPhoneOrCode: 'Mã KH: PE0400018294' },
    });
    expect(m).not.toContain('Chuyển thêm');
    expect(m).toContain('PE0400018294');
  });
});