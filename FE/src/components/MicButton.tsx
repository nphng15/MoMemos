import { useRef } from 'react';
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
}: MicButtonProps) {
  const holdActiveRef = useRef(false);
  const holdStartedAtRef = useRef(0);

  const handlePointerDown = () => {
    if (isListening || isProcessing) return;
    holdActiveRef.current = true;
    holdStartedAtRef.current = Date.now();
    onStartListening();
  };

  const handlePointerUp = () => {
    if (!holdActiveRef.current) return;
    holdActiveRef.current = false;
    const heldMs = Date.now() - holdStartedAtRef.current;
    if (heldMs > 450 && isListening) {
      onStopListening();
    }
  };

  const handleClick = () => {
    if (isProcessing) return;
    if (isListening) {
      onStopListening();
    } else if (!holdActiveRef.current) {
      onStartListening();
    }
  };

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
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={handleClick}
        aria-pressed={isListening}
        disabled={isProcessing}
        aria-busy={isProcessing}
        className={`w-full min-h-[72px] py-2.5 px-4 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:scale-[0.99] disabled:opacity-60 disabled:cursor-wait ${
          isListening
            ? 'bg-light-error text-light-on-error border-light-error'
            : 'bg-light-primary-container text-light-on-primary-container border-light-primary hover:bg-light-primary'
        }`}
      >
        <span
          className="material-symbols-outlined material-filled text-[28px]"
          aria-hidden="true"
        >
          {isProcessing ? 'hourglass_top' : isListening ? 'mic_off' : 'mic'}
        </span>
        <span className="font-label text-[18px] leading-6">
          {isProcessing ? 'Đang xử lý...' : isListening ? 'Đang nghe bác nói...' : 'Giữ để nói'}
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
