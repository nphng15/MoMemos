import type { HealthStatus } from '../api/assistantApi';

/**
 * Quyết định lượt nói này dùng ASR máy chủ hay Web Speech.
 * Lúc mở trang BE có thể chưa tải xong model; vì vậy khi chưa sẵn sàng, hỏi lại
 * /api/health (tối đa 1,5 s) mỗi lần bấm micro. Vừa gặp lỗi máy chủ thì bỏ qua
 * bước hỏi lại để không vấp lỗi lần nữa ngay.
 */
export async function shouldUseServerAsr(
  asrReady: boolean,
  checkHealth: () => Promise<HealthStatus | null>,
  recentlyUnavailable: boolean
): Promise<boolean> {
  if (asrReady) return true;
  if (recentlyUnavailable) return false;
  const health = await checkHealth();
  return health?.asr_ready === true;
}
