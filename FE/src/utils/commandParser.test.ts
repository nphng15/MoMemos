import { describe, expect, it } from 'vitest';
import { isVoiceCancelCommand, isVoiceConfirmCommand, parseUserCommand } from './commandParser';

describe('isVoiceCancelCommand / isVoiceConfirmCommand', () => {
  it.each(['không đúng', 'không phải', 'chưa đúng', 'sai rồi', 'huỷ'])(
    '%s là cancel, không phải confirm',
    (t) => {
      expect(isVoiceCancelCommand(t)).toBe(true);
      expect(isVoiceConfirmCommand(t)).toBe(false);
    }
  );

  it.each([
    'đừng chuyển',
    'dừng lại',
    'Đừng!',
    'khoan đã',
    'chờ đã',
    'đợi đã',
    'chờ chút',
    'đợi một chút',
    'hủy',
    'Huỷ giao dịch',
    'thôi',
    'không',
    'quay lại',
    'sửa lại',
    'bỏ qua',
    'đừng chuyển đi',
    'đúng không',
    'huy',
    'khong dung',
  ])('%s → cancel, không confirm', (t) => {
    expect(isVoiceCancelCommand(t)).toBe(true);
    expect(isVoiceConfirmCommand(t)).toBe(false);
  });

  it.each([
    'đúng rồi',
    'Đúng rồi.',
    'đúng',
    'xác nhận',
    'đồng ý',
    'ok',
    'chuyển đi',
    'chuyển luôn',
    'được rồi',
    'được',
    'Ừ',
    'xac nhan',
    'dong y',
  ])('%s → confirm', (t) => {
    expect(isVoiceConfirmCommand(t)).toBe(true);
    expect(isVoiceCancelCommand(t)).toBe(false);
  });

  it.each(['dung', 'dung roi', 'chuyển', 'chuyển cho Kiên 500 ngàn', 'bao nhiêu', 'okela', 'dùng'])(
    '%s → không phải confirm (mơ hồ hoặc không liên quan)',
    (t) => {
      expect(isVoiceConfirmCommand(t)).toBe(false);
    }
  );

  it('so theo ranh giới từ, không so chuỗi con', () => {
    expect(isVoiceCancelCommand('saigon')).toBe(false);
    expect(isVoiceConfirmCommand('book')).toBe(false);
  });
});

describe('parseUserCommand (giữ hành vi cũ)', () => {
  it('chuyển tiền đủ thông tin', () => {
    const o = parseUserCommand('Chuyển cho con trai Kiên 500 ngàn');
    expect(o).toMatchObject({ ok: true, intent: { action: 'transfer', amount: 500000 } });
  });
});
