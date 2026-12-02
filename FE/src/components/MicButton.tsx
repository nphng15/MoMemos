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
      aria-labelledby="voice-heading"
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-3.5 flex flex-col items-center text-center gap-2.5"
    >
      <div className="flex flex-col gap-0.5">
        <h2
          id="voice-heading"
          className="font-headline text-[19px] leading-6 text-light-on-surface"
        >
          Hoặc nói trực tiếp với MoMo
        </h2>
        <p
          className="font-body text-[14px] leading-5 text-light-on-surface-variant"
          aria-live="polite"
        >
          {speechError ?? statusMessage}
        </p>
      </div>

      <button
        type="button"
        onClick={handleClick}
        aria-pressed={isActive}
        aria-label={buttonLabel}
        disabled={isProcessing}
        aria-busy={isProcessing}
        className={`w-full min-h-[72px] py-2.5 px-4 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:scale-[0.99] disabled:opacity-60 disabled:cursor-wait ${
          isActive
            ? 'bg-light-error text-light-on-error border-light-error'
            : 'bg-light-primary-container text-light-on-primary-container border-light-primary hover:bg-light-primary'
        }`}
      >
        <span
          className="material-symbols-outlined material-filled text-[28px]"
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
