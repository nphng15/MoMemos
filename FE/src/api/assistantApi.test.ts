import { afterEach, describe, expect, it, vi } from 'vitest';
import { AsrError, checkHealth, transcribe, understand } from './assistantApi';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('assistantApi', () => {
  it('understand gửi đúng body tới /api/intent', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ intent: 'confirm', recipient_id: null, amount: null, missing: [], reply: 'ok', source: 'rules' })
    );
    vi.stubGlobal('fetch', fetchMock);
    const r = await understand('đúng rồi', 'confirm', { recipient_id: 'contact-kien', amount: null });
    expect(r.intent).toBe('confirm');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/intent');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      text: 'đúng rồi',
      stage: 'confirm',
      pending: { recipient_id: 'contact-kien', amount: null },
    });
  });

  it('understand throw khi HTTP lỗi', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ detail: 'x' }, 500)));
    await expect(understand('a', 'home', null)).rejects.toThrow();
  });

  it('transcribe gửi multipart field audio và trả text', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ text: 'xin chào', duration_ms: 10 }));
    vi.stubGlobal('fetch', fetchMock);
    const text = await transcribe(new Blob(['abc'], { type: 'audio/webm' }));
    expect(text).toBe('xin chào');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/asr');
    expect((init.body as FormData).get('audio')).toBeInstanceOf(Blob);
  });

  it('transcribe 400 (ghi âm rỗng) → AsrError kind "empty"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ detail: 'empty audio' }, 400)));
    const err = await transcribe(new Blob(['a'])).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AsrError);
    expect((err as AsrError).kind).toBe('empty');
  });

  it('transcribe 503 → AsrError kind "unavailable"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ detail: 'not loaded' }, 503)));
    const err = await transcribe(new Blob(['a'])).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AsrError);
    expect((err as AsrError).kind).toBe('unavailable');
  });

  it('transcribe lỗi mạng → AsrError kind "unavailable"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const err = await transcribe(new Blob(['a'])).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AsrError);
    expect((err as AsrError).kind).toBe('unavailable');
  });

  it('checkHealth trả null khi BE không lên', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    expect(await checkHealth()).toBeNull();
  });

  it('checkHealth trả asr_ready', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ status: 'ok', asr_ready: true, gemini_configured: false }))
    );
    expect(await checkHealth()).toMatchObject({ asr_ready: true });
  });
});
