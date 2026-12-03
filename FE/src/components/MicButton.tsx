import { DEMO_VOICE_PHRASES } from '../data/mockData';

interface MicButtonProps {
  isListening: boolean;
  speechRecognitionSupported: boolean;
  statusMessage: string;
  speechError: string | null;
  onStartListening: () => void;
  onStopListening: () => void;
  onSimulatePhrase: (phrase: string) => void;
  isProcessing?: boolean;
  /** Micro đang khởi động (chưa ghi âm thật). Bấm lúc này = dừng. */
  isStarting?: boolean;
}

export function MicButton({
  isListening,
  speechRecognitionSupported,
  statusMessage,
  speechError,
  onStartListening,
  onStopListening,
  onSimulatePhrase,
  isProcessing = false,
  isStarting = false,
}: MicButtonProps) {
  // Nút bật/tắt: bấm một lần để bật, bấm lần nữa để dừng.
  // Micro còn đang khởi động (xin quyền, hỏi lại máy chủ) cũng tính là đang bật.
  const isActive = isListening || isStarting;

  const handleClick = () => {
    if (isProcessing) return;
    if (isActive) {
      onStopListening();
    } else {
      onStartListening();
    }
  };

  const buttonLabel = isProcessing ? 'Đang xử lý...' : isActive ? 'Bấm để dừng' : 'Bấm để nói';

  return (
    <section
      aria-label="Điều khiển giọng nói"
      className="flex flex-col items-center text-center gap-3 py-2"
    >
      <p
        className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-light-surface-variant font-label text-[14px] leading-5 text-light-on-surface-variant"
        aria-live="polite"
      >
        <span
          className={`w-2 h-2 rounded-full ${isActive ? 'bg-light-error' : 'bg-light-secondary'}`}
          aria-hidden="true"
        />
        {speechError ?? statusMessage}
      </p>

      <button
        type="button"
        onClick={handleClick}
        aria-pressed={isActive}
        aria-label={buttonLabel}
        disabled={isProcessing}
        aria-busy={isProcessing}
        className={`w-32 h-32 aspect-square px-3 rounded-full border ring-4 ring-light-primary-container shadow-md flex flex-col items-center justify-center gap-1 transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:scale-[0.99] disabled:opacity-60 disabled:cursor-wait ${
          isActive
            ? 'bg-light-error text-light-on-error border-light-error'
            : 'bg-light-primary text-light-on-primary border-light-primary hover:bg-light-primary-container hover:text-light-on-primary-container'
        }`}
      >
        <span
          className="material-symbols-outlined material-filled text-[32px]"
          aria-hidden="true"
        >
          {isProcessing ? 'hourglass_top' : isActive ? 'mic_off' : 'mic'}
        </span>
        <span className="font-label text-[18px] leading-6">
          {buttonLabel}
        </span>
      </button>

      {!speechRecognitionSupported && (
        <div className="w-full pt-1 flex flex-col gap-1 text-left">
          <span className="font-label text-[12px] text-light-on-surface-variant">
            Câu nói mẫu (khi không có Mic):
          </span>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_VOICE_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => onSimulatePhrase(phrase)}
                className="px-2.5 py-1 rounded-full bg-light-surface-variant text-light-primary border border-light-outline-variant font-label text-[12px] hover:bg-light-surface-container"
              >
                “{phrase}”
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
