import { describe, expect, it } from 'vitest';
import { partialAudioToSend } from './livePartial';

const chunk = (n: number) => new Blob([new Uint8Array(n)], { type: 'audio/webm' });

describe('partialAudioToSend', () => {
  it('gửi toàn bộ phần đã ghi khi có dữ liệu mới và không có yêu cầu đang chạy', () => {
    const blob = partialAudioToSend([chunk(3), chunk(4)], 1, false, 'audio/webm');
    expect(blob?.size).toBe(7);
    expect(blob?.type).toBe('audio/webm');
  });

  it('không gửi khi chưa có dữ liệu mới', () => {
    expect(partialAudioToSend([chunk(3)], 1, false, 'audio/webm')).toBeNull();
    expect(partialAudioToSend([], 0, false, 'audio/webm')).toBeNull();
  });

  it('không gửi chồng khi yêu cầu trước chưa xong', () => {
    expect(partialAudioToSend([chunk(3), chunk(4)], 1, true, 'audio/webm')).toBeNull();
  });
});