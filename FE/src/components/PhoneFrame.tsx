import type { ReactNode } from 'react';
import { formatCurrencyVND } from '../utils/formatters';

interface PhoneFrameProps {
  balance: number;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  greeting: string;
  userName: string;
  children: ReactNode;
}

export function PhoneFrame({
  balance,
  voiceEnabled,
  onToggleVoice,
  greeting,
  userName,
  children,
}: PhoneFrameProps) {
  return (
    <div className="min-h-screen w-full bg-light-surface-container flex items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-[405px] h-[100dvh] sm:h-[720px] sm:max-h-[94vh] bg-light-surface sm:rounded-[28px] sm:border sm:border-light-outline-variant sm:shadow-xl flex flex-col overflow-hidden">
        <header className="bg-light-surface-variant border-b border-light-outline-variant px-4 pt-3 pb-3 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col min-w-0">
              <span className="font-body text-[13px] leading-4 text-light-on-surface-variant">
                {greeting} • Trợ Lý Tối Giản
              </span>
              <h1 className="font-headline text-[20px] leading-6 text-light-primary truncate">
                {userName}
              </h1>
            </div>

            <button
              type="button"
              onClick={onToggleVoice}
              aria-pressed={voiceEnabled}
              aria-label="Bật hoặc tắt giọng đọc hỗ trợ"
              className="min-h-10 px-3 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant inline-flex items-center gap-1 shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {voiceEnabled ? 'volume_up' : 'volume_off'}
              </span>
              <span className="font-label text-[13px] whitespace-nowrap">
                {voiceEnabled ? 'Đang đọc' : 'Tắt đọc'}
              </span>
            </button>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                <span className="font-display text-title-lg">M</span>
              </div>
              <div className="flex flex-col">
                <span className="font-label text-[12px] leading-4 text-light-on-surface-variant">
                  Ví MoMo của bác
                </span>
                <span
                  className="font-headline text-[20px] leading-6 text-light-on-surface tabular-nums"
                  aria-live="polite"
                >
                  {formatCurrencyVND(balance)}
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-light-surface-variant text-light-primary border border-light-outline-variant font-label text-[12px] whitespace-nowrap">
              Chữ to
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 py-3 flex flex-col gap-3 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
