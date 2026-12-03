import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DeviceStatusBar } from './DeviceStatusBar';

describe('DeviceStatusBar', () => {
  it('chỉ trang trí: ẩn với trình đọc màn hình, có giờ và tai thỏ', () => {
    const m = renderToStaticMarkup(createElement(DeviceStatusBar));
    expect(m).toContain('aria-hidden="true"');
    expect(m).toContain('9:41');
    expect(m).toContain('data-island');
  });
});
