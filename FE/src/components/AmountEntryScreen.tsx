import { useState, type CSSProperties } from 'react';
import type { Contact } from '../types/assistant';
import { formatCurrencyVND, numberToVietnameseWords } from '../utils/formatters';
import { DeviceStatusBar } from './DeviceStatusBar';
import { Icon, VoicePanel } from './HomeScreen';
import { NumberPad } from './NumberPad';

interface AmountEntryScreenProps {
  recipient: Contact;
  senderName: string;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  isListening: boolean;
  isStarting: boolean;
  isProcessing: boolean;
  speechRecognitionSupported: boolean;
  statusMessage: string;
  speechError: string | null;
  showVoicePanel: boolean;
  liveTranscript?: string;
  onStartListening: () => void;
  onStopListening: () => void;
  onDismissVoice: () => void;
  onCommand: (command: string) => void;
  onBack: () => void;
  /** Bấm Tiếp tục với số tiền đã nhập. */
  onSubmit: (amount: number) => void;
  /** Nói số tiền thay vì bấm phím. */
  onSpeakAmount: () => void;
}

const PINK = '#EB2F96';
const MAX_AMOUNT = 999_999_999;
const PINK_WAVE: CSSProperties = {
  backgroundColor: '#FBE3EF',
  backgroundImage:
    'repeating-linear-gradient(172deg, transparent 0 14px, rgba(255,255,255,.45) 15px 18px, transparent 19px 31px)',
};

const QUICK_AMOUNTS = [100_000, 200_000, 500_000];
/** Cập nhật số tiền theo phím vừa bấm. */
export function applyKey(value: number, key: string): number {
  if (key === 'back') return Math.floor(value / 10);
  if (value === 0 && (key === '0' || key === '000')) return 0;
  const next = Number(`${value}${key}`);
  return next > MAX_AMOUNT ? value : next;
}

const plain = (n: number) => formatCurrencyVND(n).replace(/đ$/, '');

export function AmountEntryScreen(props: AmountEntryScreenProps) {
  const {
    recipient,
    senderName,
    voiceEnabled,
    onToggleVoice,
    isListening,
    isStarting,
    isProcessing,
    speechRecognitionSupported,
    statusMessage,
    speechError,
    showVoicePanel,
    liveTranscript = '',
    onStartListening,
    onStopListening,
    onDismissVoice,
    onCommand,
    onBack,
    onSubmit,
    onSpeakAmount,
  } = props;
  const [amount, setAmount] = useState(0);
  const isActive = isListening || isStarting;
  const toggleMic = () => {
    if (isProcessing) return;
    if (isActive) onStopListening();
    else onStartListening();
  };
  // Lời nhắn mặc định viết không dấu, giống MoMo.
  const plainName = senderName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'D');
  const message = `${plainName.toUpperCase()} chuyen tien qua MoMo`;

  return (
    <div className="min-h-screen w-full bg-light-surface-container flex items-center justify-center p-0 sm:p-4">
      <div className="page-in relative w-full max-w-[412px] sm:max-w-[436px] h-[100dvh] sm:h-[916px] sm:max-h-[calc(100dvh-2rem)] bg-[#F3F3F7] device-frame flex flex-col overflow-hidden">
        <DeviceStatusBar />
        <main className="flex-1 min-h-0 overflow-y-auto">
          <div className="px-4 pt-4 sm:pt-12 pb-4" style={PINK_WAVE}>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                aria-label="Quay lại"
                className="w-10 h-10 rounded-full bg-white border border-[#E9DFE5] inline-flex items-center justify-center"
              >
                <Icon name="arrow_back" className="text-[22px] text-[#28252B]" />
              </button>
              <h1 className="flex-1 font-headline text-[20px] text-[#28252B]">Đến ví MoMo</h1>
              <span className="h-10 px-3 rounded-full bg-white border border-[#E9DFE5] inline-flex items-center gap-2 text-[#28252B]">
                <Icon name="support_agent" className="text-[22px]" />
                <span className="h-5 w-px bg-[#DDD]" />
                <Icon name="home" className="text-[22px]" />
              </span>
            </div>
          </div>

          <div className="px-3 flex flex-col gap-3">
            {/* Thẻ người nhận + kiểm tra lừa đảo */}
            <section aria-label="Người nhận" className="rounded-[20px] overflow-hidden bg-[#E9F8EE] border border-[#CDEFD8]">
              <div className="px-4 py-3.5 flex items-center gap-3 text-white rounded-[20px]" style={{ backgroundColor: '#A50064' }}>
                <span className="w-12 h-12 shrink-0 rounded-full bg-white inline-flex items-center justify-center text-[26px]" aria-hidden="true">
                  {recipient.avatarEmoji}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-headline text-[17px] leading-6 uppercase truncate">{recipient.name}</p>
                  <p className="font-body text-[15px] text-white/90 tabular-nums">{recipient.phone} - Ví MoMo</p>
                </div>
                <Icon name="chevron_right" className="text-[24px]" />
              </div>
              <div className="px-4 py-2.5 flex items-center gap-2">
                <Icon name="check_circle" className="text-[20px] text-[#1E9E52]" />
                <span className="flex-1 font-body text-[14px] text-[#28252B]">Chưa ghi nhận báo cáo lừa đảo</span>
                <span className="px-2 py-0.5 rounded-full bg-white font-label text-[11px] text-[#8A3FD1]">✦ Bảo mật bởi AI</span>
              </div>
            </section>

            {/* Số tiền */}
            <section className="rounded-[20px] bg-white px-4 pt-3 pb-3">
              <p className="font-body text-[14px] text-[#7F7A82]">
                Số tiền chuyển <span className="text-[#E6324F]">*</span>
              </p>
              <div className="mt-1 flex items-center gap-2 border-b-2 pb-1" style={{ borderColor: PINK }}>
                <p className="flex-1 font-display text-[32px] leading-10 text-[#28252B] tabular-nums" aria-live="polite">
                  {plain(amount)}
                  <span className="inline-block w-[2px] h-8 ml-0.5 align-middle animate-pulse" style={{ backgroundColor: PINK }} aria-hidden="true" />
                </p>
                <button
                  type="button"
                  onClick={onSpeakAmount}
                  disabled={isProcessing}
                  aria-label="Nói số tiền"
                  className="h-10 px-3 rounded-full text-white inline-flex items-center gap-1 font-title text-[14px] disabled:opacity-60"
                  style={{ backgroundColor: PINK }}
                >
                  <Icon name="mic" className="text-[20px] material-filled" />
                  Nói
                </button>
              </div>
              <p className="mt-1.5 min-h-5 font-body text-[13px] text-[#7F7A82]">
                {amount > 0 ? numberToVietnameseWords(amount) : ' '}
              </p>
            </section>

            {/* Lời nhắn (chỉ hiển thị) */}
            <section className="rounded-[20px] bg-white px-4 pt-3 pb-3">
              <p className="font-body text-[14px] text-[#7F7A82]">Lời nhắn ({message.length}/70)</p>
              <p className="mt-1 pb-1 border-b border-[#E6E3E8] font-body text-[17px] text-[#28252B]">{message}</p>
            </section>
          </div>
        </main>

        {/* Tiếp tục + bàn phím số */}
        <div className="shrink-0 bg-white pt-3">
          <div className="px-3">
            <button
              type="button"
              onClick={() => onSubmit(amount)}
              disabled={amount === 0}
              className="h-14 w-full rounded-2xl font-headline text-[18px] text-white disabled:bg-[#ECECF0] disabled:text-[#B5B3BA]"
              style={amount === 0 ? undefined : { backgroundColor: PINK }}
            >
              Tiếp tục
            </button>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {QUICK_AMOUNTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAmount(value)}
                  className="h-10 rounded-full bg-[#F1F1F4] font-title text-[15px] text-[#28252B] tabular-nums"
                >
                  {plain(value)}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2.5">
            <NumberPad leftKey="000" onKey={(key) => setAmount((v) => applyKey(v, key))} />
          </div>
        </div>

        {showVoicePanel && (
          <>
            <div className="absolute inset-0 z-10 bg-black/25" aria-hidden="true" onClick={onDismissVoice} />
            <VoicePanel
              liveTranscript={liveTranscript}
              isListening={isActive}
              isProcessing={isProcessing}
              statusMessage={statusMessage}
              speechError={speechError}
              voiceEnabled={voiceEnabled}
              speechRecognitionSupported={speechRecognitionSupported}
              onToggleMic={toggleMic}
              onToggleVoice={onToggleVoice}
              onClose={onDismissVoice}
              onCommand={onCommand}
            />
          </>
        )}
      </div>
    </div>
  );
}