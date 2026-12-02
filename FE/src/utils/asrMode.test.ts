import { describe, expect, it, vi } from 'vitest';
import { shouldUseServerAsr } from './asrMode';

describe('shouldUseServerAsr (kiểm tra lại /api/health khi bấm micro)', () => {
  it('đã sẵn sàng → dùng máy chủ, không gọi health', async () => {
    const check = vi.fn();
    await expect(shouldUseServerAsr(true, check, false)).resolves.toBe(true);
    expect(check).not.toHaveBeenCalled();
  });

  it('chưa sẵn sàng lúc mở trang, giờ BE đã tải xong → chuyển sang máy chủ', async () => {
    const check = vi.fn().mockResolvedValue({ asr_ready: true });
    await expect(shouldUseServerAsr(false, check, false)).resolves.toBe(true);
    expect(check).toHaveBeenCalledOnce();
  });

  it.each([null, { asr_ready: false }])('health trả %o → dùng Web Speech', async (health) => {
    await expect(shouldUseServerAsr(false, vi.fn().mockResolvedValue(health), false)).resolves.toBe(false);
  });

  it('vừa báo lỗi máy chủ → không hỏi lại ngay, dùng Web Speech', async () => {
    const check = vi.fn().mockResolvedValue({ asr_ready: true });
    await expect(shouldUseServerAsr(false, check, true)).resolves.toBe(false);
    expect(check).not.toHaveBeenCalled();
  });
});
