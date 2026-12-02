import { describe, expect, it } from 'vitest';
import {
  MIC_BUSY_MESSAGE,
  MIC_DENIED_MESSAGE,
  MIC_GENERIC_MESSAGE,
  MIC_NOT_FOUND_MESSAGE,
  micErrorMessage,
} from './useServerRecorder';

const domError = (name: string) => Object.assign(new Error(name), { name });

describe('micErrorMessage', () => {
  it.each([
    ['NotAllowedError', MIC_DENIED_MESSAGE],
    ['SecurityError', MIC_DENIED_MESSAGE],
    ['NotFoundError', MIC_NOT_FOUND_MESSAGE],
    ['OverconstrainedError', MIC_NOT_FOUND_MESSAGE],
    ['NotReadableError', MIC_BUSY_MESSAGE],
    ['AbortError', MIC_GENERIC_MESSAGE],
  ])('%s → câu nhắc phù hợp', (name, expected) => {
    expect(micErrorMessage(domError(name))).toBe(expected);
  });

  it('không có micro → không bảo bác cấp quyền', () => {
    expect(micErrorMessage(domError('NotFoundError'))).toContain('Không tìm thấy Micro');
  });

  it('lỗi lạ / không phải object → câu chung', () => {
    expect(micErrorMessage(undefined)).toBe(MIC_GENERIC_MESSAGE);
    expect(micErrorMessage('boom')).toBe(MIC_GENERIC_MESSAGE);
    expect(micErrorMessage({ name: 'Whatever' })).toBe(MIC_GENERIC_MESSAGE);
  });
});
