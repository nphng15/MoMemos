import { useCallback, useEffect, useRef, useState } from 'react';
import { AsrError, transcribe } from '../api/assistantApi';
import { partialAudioToSend } from '../utils/livePartial';

export type ServerRecorderErrorKind = 'empty' | 'unavailable' | 'mic';

export interface UseServerRecorderOptions {
  onTranscript: (text: string) => void;
  onError: (message: string, kind: ServerRecorderErrorKind) => void;
}

const MAX_RECORDING_MS = 8_000;
const PREFERRED_MIME = 'audio/webm;codecs=opus';
// Lấy dữ liệu ghi âm mỗi 500 ms; cứ ~1 s gửi phần đã ghi để hiện chữ tạm thời.
const CHUNK_MS = 500;
const PARTIAL_EVERY_MS = 1_000;

export const EMPTY_TRANSCRIPT_MESSAGE = 'Chưa nghe rõ. Bấm Micro và nói lại.';
export const ASR_UNAVAILABLE_MESSAGE =
  'Máy chủ nhận giọng nói đang bận. Bấm Micro và nói lại để dùng nhận giọng nói trên máy.';
export const MIC_DENIED_MESSAGE = 'Hãy cho phép trình duyệt dùng Micro để nói.';
export const MIC_NOT_FOUND_MESSAGE =
  'Không tìm thấy Micro trên máy. Kiểm tra Micro hoặc chọn dịch vụ có sẵn.';
export const MIC_BUSY_MESSAGE = 'Micro đang được ứng dụng khác sử dụng. Vui lòng thử lại sau.';
export const MIC_GENERIC_MESSAGE = 'Không bật được Micro. Vui lòng thử lại.';

/** Đổi lỗi getUserMedia thành câu nhắc phù hợp (theo err.name). */
export function micErrorMessage(err: unknown): string {
  const name =
    typeof err === 'object' && err !== null && 'name' in err
      ? String((err as { name: unknown }).name)
      : '';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return MIC_DENIED_MESSAGE;
    case 'NotFoundError':
    case 'OverconstrainedError':
      return MIC_NOT_FOUND_MESSAGE;
    case 'NotReadableError':
      return MIC_BUSY_MESSAGE;
    default:
      return MIC_GENERIC_MESSAGE;
  }
}

/**
 * Ghi âm bằng MediaRecorder rồi gửi lên /api/asr.
 * - Tự dừng sau 8 giây.
 * - Luôn giải phóng micro khi dừng.
 * - cancel(): bỏ bản ghi/kết quả đang chờ (ví dụ khi người dùng bấm Huỷ).
 */
export function useServerRecorder({ onTranscript, onError }: UseServerRecorderOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  /** Chữ tạm thời trong lúc đang nói (live text). */
  const [partialTranscript, setPartialTranscript] = useState('');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startingRef = useRef(false);
  const stopRequestedRef = useRef(false);
  const generationRef = useRef(0);
  const processingRef = useRef(false);
  const partialTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const partialInFlightRef = useRef(false);
  const partialSentCountRef = useRef(0);

  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);
  onTranscriptRef.current = onTranscript;
  onErrorRef.current = onError;

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const clearPartialTimer = () => {
    if (partialTimerRef.current !== null) {
      clearInterval(partialTimerRef.current);
      partialTimerRef.current = null;
    }
  };

  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const stop = useCallback(() => {
    if (startingRef.current) {
      stopRequestedRef.current = true;
      return;
    }
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore: already stopped
      }
    }
  }, []);

  const handleBlob = useCallback(async (blob: Blob, generation: number) => {
    if (blob.size === 0) {
      onErrorRef.current(EMPTY_TRANSCRIPT_MESSAGE, 'empty');
      return;
    }
    processingRef.current = true;
    setIsProcessing(true);
    try {
      const text = await transcribe(blob);
      if (generation !== generationRef.current) return;
      setPartialTranscript('');
      if (!text) {
        onErrorRef.current(EMPTY_TRANSCRIPT_MESSAGE, 'empty');
      } else {
        onTranscriptRef.current(text);
      }
    } catch (err) {
      if (generation !== generationRef.current) return;
      if (err instanceof AsrError && err.kind === 'empty') {
        onErrorRef.current(EMPTY_TRANSCRIPT_MESSAGE, 'empty');
      } else {
        onErrorRef.current(ASR_UNAVAILABLE_MESSAGE, 'unavailable');
      }
    } finally {
      if (generation === generationRef.current) {
        processingRef.current = false;
        setIsProcessing(false);
      }
    }
  }, []);

  const start = useCallback(async () => {
    if (startingRef.current || recorderRef.current || processingRef.current) return;
    startingRef.current = true;
    setIsStarting(true);
    stopRequestedRef.current = false;
    const generation = generationRef.current;

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      startingRef.current = false;
      setIsStarting(false);
      onErrorRef.current(micErrorMessage(err), 'mic');
      return;
    }

    if (generation !== generationRef.current) {
      // Bị huỷ trong lúc xin quyền micro.
      stream.getTracks().forEach((track) => track.stop());
      startingRef.current = false;
      setIsStarting(false);
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      stream.getTracks().forEach((track) => track.stop());
      startingRef.current = false;
      setIsStarting(false);
      onErrorRef.current(ASR_UNAVAILABLE_MESSAGE, 'unavailable');
      return;
    }

    const mimeType =
      typeof MediaRecorder.isTypeSupported === 'function' &&
      MediaRecorder.isTypeSupported(PREFERRED_MIME)
        ? PREFERRED_MIME
        : undefined;

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    } catch {
      stream.getTracks().forEach((track) => track.stop());
      startingRef.current = false;
      setIsStarting(false);
      onErrorRef.current(ASR_UNAVAILABLE_MESSAGE, 'unavailable');
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];
    partialSentCountRef.current = 0;
    partialInFlightRef.current = false;
    setPartialTranscript('');

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      clearTimer();
      clearPartialTimer();
      releaseStream();
      recorderRef.current = null;
      setIsRecording(false);
      if (generation !== generationRef.current) return;
      const blob = new Blob(chunksRef.current, {
        type: recorder.mimeType || mimeType || 'audio/webm',
      });
      chunksRef.current = [];
      void handleBlob(blob, generation);
    };

    recorderRef.current = recorder;
    try {
      recorder.start(CHUNK_MS);
    } catch {
      recorderRef.current = null;
      releaseStream();
      startingRef.current = false;
      setIsStarting(false);
      onErrorRef.current(ASR_UNAVAILABLE_MESSAGE, 'unavailable');
      return;
    }

    setIsRecording(true);
    startingRef.current = false;
    setIsStarting(false);
    timerRef.current = setTimeout(() => stop(), MAX_RECORDING_MS);

    // Chữ tạm thời: lỗi ở đây bỏ qua, kết quả cuối vẫn lấy từ bản ghi đầy đủ.
    partialTimerRef.current = setInterval(() => {
      if (recorderRef.current !== recorder) return;
      const chunks = chunksRef.current.slice();
      const blob = partialAudioToSend(
        chunks,
        partialSentCountRef.current,
        partialInFlightRef.current,
        recorder.mimeType || mimeType || 'audio/webm'
      );
      if (!blob) return;
      partialSentCountRef.current = chunks.length;
      partialInFlightRef.current = true;
      transcribe(blob)
        .then((text) => {
          // Bỏ kết quả về muộn (đã huỷ, hoặc đã có kết quả cuối).
          if (generation !== generationRef.current || recorderRef.current !== recorder) return;
          if (text) setPartialTranscript(text);
        })
        .catch(() => {})
        .finally(() => {
          partialInFlightRef.current = false;
        });
    }, PARTIAL_EVERY_MS);

    if (stopRequestedRef.current) {
      stopRequestedRef.current = false;
      stop();
    }
  }, [handleBlob, stop]);

  const cancel = useCallback(() => {
    generationRef.current += 1;
    clearPartialTimer();
    setPartialTranscript('');
    stopRequestedRef.current = false;
    clearTimer();
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore
      }
    }
    recorderRef.current = null;
    releaseStream();
    processingRef.current = false;
    setIsRecording(false);
    setIsProcessing(false);
  }, []);

  useEffect(() => cancel, [cancel]);

  return { isRecording, isStarting, isProcessing, partialTranscript, start, stop, cancel };
}
