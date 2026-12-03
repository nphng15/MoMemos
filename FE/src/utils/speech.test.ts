import { describe, expect, it } from 'vitest';
import { DEFAULT_INTENT } from '../data/mockData';
import type { ParsedIntent } from '../types/assistant';
import { buildConfirmationSpeech, buildInsufficientBalanceSpeech } from './speech';

const transfer: ParsedIntent = { ...DEFAULT_INTENT, action: 'transfer', recipientName: 'Con trai Kiên', amount: 500_000 };

describe('buildConfirmationSpeech', () => {
  it('đủ số dư → đọc lại giao dịch và cách xác nhận', () => {
    const s = buildConfirmationSpeech(transfer, 2_450_000);
    expect(s).toContain('Con trai Kiên');
    expect(s).toContain('năm trăm nghìn');
    expect(s).toContain('bấm Xác nhận');
    expect(s).not.toContain('Đúng rồi');
    expect(s).not.toContain('không đủ');
  });

  it('thiếu số dư → nói rõ số dư không đủ, không mời nói "Đúng rồi"', () => {
    const s = buildConfirmationSpeech({ ...transfer, amount: 3_000_000 }, 2_450_000);
    expect(s).toBe('Số dư không đủ để chuyển ba triệu đồng. Nói Hủy để làm lại.');
    expect(s).not.toContain('Đúng rồi');
  });

  it('số dư vừa đủ vẫn là đủ', () => {
    expect(buildConfirmationSpeech({ ...transfer, amount: 2_450_000 }, 2_450_000)).not.toContain('không đủ');
  });
});

describe('buildInsufficientBalanceSpeech', () => {
  it.each([
    ['electric_bill', 'đóng tiền điện'],
    ['water_bill', 'đóng tiền nước'],
    ['topup', 'nạp tiền điện thoại'],
  ] as const)('%s → "%s"', (action, verb) => {
    const s = buildInsufficientBalanceSpeech({ ...transfer, action, amount: 100_000 });
    expect(s).toContain(`không đủ để ${verb} một trăm nghìn đồng`);
  });
});
