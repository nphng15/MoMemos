export type IntentName =
  | 'transfer'
  | 'electric_bill'
  | 'water_bill'
  | 'topup'
  | 'confirm'
  | 'cancel'
  | 'unknown';

export interface IntentResult {
  intent: IntentName;
  recipient_id: string | null;
  amount: number | null;
  missing: ('recipient' | 'amount')[];
  reply: string;
  source: 'gemini' | 'rules';
}

export type IntentStage = 'home' | 'confirm';

export interface PendingSlots {
  recipient_id: string | null;
  amount: number | null;
}

export interface HealthStatus {
  asr_ready: boolean;
  gemini_configured?: boolean;
}

const REQUEST_TIMEOUT_MS = 8_000;
const HEALTH_TIMEOUT_MS = 1_500;

/**
 * Lỗi nhận dạng giọng nói phía máy chủ.
 * - `empty`: BE trả 400 (ghi âm rỗng/không giải mã được) hoặc text rỗng → bảo người dùng nói lại.
 * - `unavailable`: 503, lỗi mạng, hết giờ, lỗi khác → coi như BE không dùng được.
 */
export class AsrError extends Error {
  readonly kind: 'empty' | 'unavailable';

  constructor(kind: 'empty' | 'unavailable', message: string) {
    super(message);
    this.name = 'AsrError';
    this.kind = kind;
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function fileNameFor(blob: Blob): string {
  const type = blob.type.toLowerCase();
  if (type.includes('ogg')) return 'speech.ogg';
  if (type.includes('wav')) return 'speech.wav';
  return 'speech.webm';
}

export async function transcribe(blob: Blob): Promise<string> {
  const form = new FormData();
  form.append('audio', blob, fileNameFor(blob));

  let response: Response;
  try {
    response = await fetchWithTimeout('/api/asr', { method: 'POST', body: form }, REQUEST_TIMEOUT_MS);
  } catch (err) {
    throw new AsrError('unavailable', `ASR request failed: ${String(err)}`);
  }

  if (response.status === 400) {
    throw new AsrError('empty', 'ASR: audio empty or undecodable');
  }
  if (!response.ok) {
    throw new AsrError('unavailable', `ASR HTTP ${response.status}`);
  }

  let data: { text?: unknown };
  try {
    data = (await response.json()) as { text?: unknown };
  } catch {
    throw new AsrError('unavailable', 'ASR: invalid JSON');
  }
  return typeof data.text === 'string' ? data.text.trim() : '';
}

export async function understand(
  text: string,
  stage: IntentStage,
  pending: PendingSlots | null
): Promise<IntentResult> {
  const response = await fetchWithTimeout(
    '/api/intent',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, stage, pending }),
    },
    REQUEST_TIMEOUT_MS
  );
  if (!response.ok) {
    throw new Error(`Intent HTTP ${response.status}`);
  }
  const data = (await response.json()) as IntentResult;
  if (!data || typeof data.intent !== 'string') {
    throw new Error('Intent: invalid response');
  }
  return {
    ...data,
    missing: Array.isArray(data.missing) ? data.missing : [],
    reply: typeof data.reply === 'string' ? data.reply : '',
  };
}

export async function checkHealth(): Promise<HealthStatus | null> {
  try {
    const response = await fetchWithTimeout('/api/health', { method: 'GET' }, HEALTH_TIMEOUT_MS);
    if (!response.ok) return null;
    const data = (await response.json()) as { asr_ready?: unknown; gemini_configured?: unknown };
    return {
      asr_ready: data.asr_ready === true,
      gemini_configured: data.gemini_configured === true,
    };
  } catch {
    return null;
  }
}
