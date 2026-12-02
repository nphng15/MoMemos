import type { ParsedIntent, TransactionRecord } from '../types/assistant';
import { formatCurrencyVND, numberToVietnameseWords } from '../utils/formatters';

interface ConfirmationCardProps {
  intent: ParsedIntent;
  completedRecord: TransactionRecord | null;
  insufficientBalance: boolean;
  isListeningConfirm: boolean;
  onConfirm: () => void;
  onReset: () => void;
  onReplayVoice: () => void;
  onToggleVoiceConfirm: () => void;
  isProcessing?: boolean;
}

export function ConfirmationCard({
  intent,
  completedRecord,
  insufficientBalance,
  isListeningConfirm,
  onConfirm,
  onReset,
  onReplayVoice,
  onToggleVoiceConfirm,
  isProcessing = false,
}: ConfirmationCardProps) {
  const amountText = formatCurrencyVND(intent.amount);
  const amountWords = numberToVietnameseWords(intent.amount);

  return (
    <section aria-labelledby="confirm-heading" className="flex-1 flex flex-col justify-between gap-3">
      <article className="bg-light-surface-container-lowest border border-light-outline rounded-xl p-4 flex flex-col gap-3.5">
        <header className="flex items-center justify-between gap-2 pb-2.5 border-b border-light-outline-variant">
          <div className="flex items-center gap-1.5">
            <span
              className="material-symbols-outlined material-filled text-light-secondary shrink-0"
              aria-hidden="true"
            >
              verified_user
            </span>
            <h2 id="confirm-heading" className="font-headline text-[19px] leading-6 text-light-on-surface">
              Xác nhận giao dịch
            </h2>
          </div>

          <button
            type="button"
            onClick={onReplayVoice}
            aria-label="Đọc lại thông tin giao dịch"
            className="min-h-10 px-3 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant inline-flex items-center gap-1 shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              record_voice_over
            </span>
            <span className="font-label text-[13px] whitespace-nowrap">Nghe lại</span>
          </button>
        </header>

        <div className="flex flex-col gap-1 bg-light-surface-variant border border-light-outline-variant rounded-lg p-3.5">
          <span className="font-label text-[13px] text-light-primary">{intent.actionLabel}</span>
          <p className="font-headline text-[22px] leading-7 text-light-on-surface">
            {intent.recipientName}
          </p>
          <p className="font-mono text-[15px] leading-5 text-light-on-surface-variant tabular-nums">
            {intent.recipientPhoneOrCode}
          </p>
          <p className="font-display text-[32px] leading-9 text-light-primary tabular-nums pt-1">
            {amountText}
          </p>
          <p className="font-body text-[14px] leading-5 text-light-on-surface-variant">
            ({amountWords})
          </p>
        </div>

        {insufficientBalance && !completedRecord && (
          <div
            className="bg-light-error-container border border-light-error rounded-lg p-3 text-light-on-error-container font-body text-[15px] leading-5"
            role="alert"
          >
            Số dư ví hiện tại không đủ cho giao dịch này. Bác vui lòng chọn số tiền nhỏ hơn.
          </div>
        )}

        {completedRecord && (
          <div
            className="bg-light-secondary-container border border-light-secondary rounded-lg p-3 flex items-center gap-2.5"
            role="status"
            aria-live="polite"
          >
            <span
              className="material-symbols-outlined material-filled text-light-secondary text-[28px] shrink-0"
              aria-hidden="true"
            >
              check_circle
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-[17px] leading-5 text-light-on-secondary-container">
                Đã hoàn tất giao dịch!
              </span>
              <span className="font-body text-[14px] leading-5 text-light-on-secondary-container">
                Đã thực hiện {formatCurrencyVND(completedRecord.intent.amount)} —{' '}
                {completedRecord.intent.recipientName}.
              </span>
            </div>
          </div>
        )}

        <footer className="grid grid-cols-1 gap-2.5 pt-1">
          {!completedRecord ? (
            <>
              <button
                type="button"
                onClick={onConfirm}
                disabled={insufficientBalance}
                className="min-h-[54px] w-full px-4 py-2.5 rounded-full bg-light-secondary text-light-on-secondary border border-light-secondary font-label text-[17px] inline-flex items-center justify-center gap-2 transition-colors duration-state-change ease-state-change hover:bg-light-tertiary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  check
                </span>
                <span>Đúng rồi — Chuyển ngay</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleVoiceConfirm}
                  aria-pressed={isListeningConfirm}
                  disabled={insufficientBalance || isProcessing}
                  aria-busy={isProcessing}
                  className={`min-h-12 px-3 rounded-full border font-label text-[14px] inline-flex items-center justify-center gap-1.5 transition-colors duration-state-change ease-state-change disabled:opacity-60 ${
                    isListeningConfirm
                      ? 'bg-light-error text-light-on-error border-light-error'
                      : 'bg-light-surface-variant text-light-primary border-light-primary hover:bg-light-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {isProcessing ? 'hourglass_top' : isListeningConfirm ? 'mic_off' : 'mic'}
                  </span>
                  <span>
                    {isProcessing
                      ? 'Đang xử lý...'
                      : isListeningConfirm
                        ? 'Bấm để dừng'
                        : 'Nói "Đúng rồi"'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onReset}
                  className="min-h-12 px-3 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-[14px] inline-flex items-center justify-center transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low"
                >
                  <span>Sửa lại yêu cầu</span>
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onReset}
              className="min-h-[54px] w-full px-4 py-2.5 rounded-full bg-light-primary-container text-light-on-primary-container border border-light-primary font-label text-[17px] inline-flex items-center justify-center gap-2 transition-colors duration-state-change ease-state-change hover:bg-light-primary"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                home
              </span>
              <span>Làm giao dịch khác</span>
            </button>
          )}
        </footer>
      </article>
    </section>
  );
}
