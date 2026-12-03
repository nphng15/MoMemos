import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PhoneFrame } from './PhoneFrame';

describe('PhoneFrame', () => {
  it('keeps voice support available without visible text labels', () => {
    const markup = renderToStaticMarkup(
      createElement(
        PhoneFrame,
        {
          balance: 2_450_000,
          voiceEnabled: true,
          onToggleVoice: () => {},
          greeting: 'Chào buổi sáng!',
          userName: 'Bác Nguyễn Văn Hùng',
          children: 'Nội dung',
        }
      )
    );

    expect(markup).toContain('aria-label="Bật hoặc tắt giọng đọc hỗ trợ"');
    expect(markup).not.toContain('Đang đọc');
    expect(markup).not.toContain('Tắt đọc');
    expect(markup).not.toContain('Chữ to');
  });
});
