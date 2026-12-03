/**
 * Phần âm thanh cần gửi lên /api/asr để lấy chữ tạm thời (live text).
 *
 * Mô hình ASR trên máy chủ là loại offline (nhận cả đoạn), nên để có chữ chạy
 * trong lúc nói, FE gửi lại TOÀN BỘ phần đã ghi (các chunk WebM nối lại vẫn là
 * một file hợp lệ). Trả về null khi chưa có dữ liệu mới hoặc yêu cầu trước chưa xong,
 * để không dồn yêu cầu lên máy chủ.
 */
export function partialAudioToSend(
  chunks: Blob[],
  sentCount: number,
  inFlight: boolean,
  mimeType: string
): Blob | null {
  if (inFlight || chunks.length === 0 || chunks.length <= sentCount) return null;
  return new Blob(chunks, { type: mimeType });
}
