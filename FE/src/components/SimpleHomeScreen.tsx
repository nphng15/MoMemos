import { formatCurrencyVND } from '../utils/formatters';
import { Icon, VoicePanel } from './HomeScreen';

interface SimpleHomeScreenProps {
  balance: number;
  greetingName: string;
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
  onSwitchToFull: () => void;
  /** Mở màn Chuyển tiền (danh sách người nhận). */
  onOpenTransfer?: () => void;
}

const PINK = '#EB2F96';

/** Việc người lớn tuổi hay làm, xếp theo mức thường dùng. */
const COMMON_ACTIONS = [
  {
    title: 'Chuyển tiền',
    detail: 'Chọn người thân',
    command: 'Chuyển cho con trai Kiên 500 ngàn',
    icon: 'currency_exchange',
    color: '#E6324F',
    tint: '#FDECEF',
    opensTransfer: true,
  },
  {
    title: 'Tiền điện',
    detail: 'Tháng này • 685.000đ',
    command: 'Đóng tiền điện tháng này',
    icon: 'bolt',
    color: '#E58A00',
    tint: '#FFF4E0',
  },
  {
    title: 'Nạp tiền điện thoại',
    detail: 'Số của tôi • 100.000đ',
    command: 'Nạp điện thoại 100 ngàn',
    icon: 'phone_iphone',
    color: '#168DD0',
    tint: '#E8F4FC',
  },
  {
    title: 'Tiền nước',
    detail: 'Tháng này • 142.000đ',
    command: 'Đóng tiền nước tháng này',
    icon: 'water_drop',
    color: '#13A89E',
    tint: '#E5F7F5',
  },
];

export function SimpleHomeScreen({
  balance,
  greetingName,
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
  onSwitchToFull,
  onOpenTransfer,
}: SimpleHomeScreenProps) {
  const isActive = isListening || isStarting;
  const toggleMic = () => {
    if (isProcessing) return;
    if (isActive) onStopListening();
    else onStartListening();
  };
  const micLabel = isProcessing ? 'Đang xử lý...' : isActive ? 'Bấm để dừng' : 'Bấm để nói';
  const micText = isProcessing ? 'Đang hiểu…' : isActive ? 'Bấm để dừng' : 'Bấm để nói';

  return (
    <div className="min-h-screen w-full bg-light-surface-container flex items-center justify-center p-0 sm:p-4">
      <div className="page-in relative w-full max-w-[412px] h-[100dvh] sm:h-[892px] sm:max-h-[calc(100dvh-2rem)] bg-[#FFF7FB] sm:rounded-[28px] sm:border sm:border-light-outline-variant sm:shadow-xl flex flex-col overflow-hidden">
        <main className="flex-1 min-h-0 overflow-y-auto px-4 pt-5 pb-6 flex flex-col gap-5 [&>*]:shrink-0">
          {/* Lời chào + số dư */}
          <header className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-headline text-[24px] leading-8 text-[#28252B]">Xin chào, {greetingName}</p>
              <button
                type="button"
                onClick={onToggleVoice}
                aria-pressed={voiceEnabled}
                aria-label="Bật hoặc tắt giọng đọc hỗ trợ"
                className="w-12 h-12 rounded-full bg-white border border-[#F0D3E2] inline-flex items-center justify-center"
                style={{ color: PINK }}
              >
                <Icon name={voiceEnabled ? 'volume_up' : 'volume_off'} className="text-[26px]" />
              </button>
            </div>
            <div className="rounded-3xl bg-white border border-[#F3D9E7] px-5 py-4 shadow-sm">
              <p className="font-body text-[17px] text-[#6B666D]">Số dư Ví MoMo</p>
              <p className="font-display text-[34px] leading-10 text-[#28252B] tabular-nums" aria-live="polite">
                {formatCurrencyVND(balance)}
              </p>
            </div>
          </header>

          {/* Việc hay làm */}
          <section aria-labelledby="common-actions" className="flex flex-col gap-3">
            <h2 id="common-actions" className="font-headline text-[20px] text-[#28252B]">
              Dịch vụ thường dùng
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {COMMON_ACTIONS.map((action) => (
                <button
                  key={action.title}
                  type="button"
                  onClick={() =>
                    action.opensTransfer && onOpenTransfer ? onOpenTransfer() : onCommand(action.command)
                  }
                  aria-label={`${action.title} — ${action.detail}`}
                  className="min-h-[132px] rounded-3xl bg-white border border-[#ECE6EA] p-4 flex flex-col items-start gap-2 text-left shadow-sm active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#EB2F96]"
                >
                  <span
                    className="w-12 h-12 rounded-2xl inline-flex items-center justify-center"
                    style={{ backgroundColor: action.tint, color: action.color }}
                  >
                    <Icon name={action.icon} className="text-[30px] material-filled" />
                  </span>
                  <span className="font-headline text-[18px] leading-6 text-[#28252B]">{action.title}</span>
                  <span className="font-body text-[14px] leading-5 text-[#6B666D]">{action.detail}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Nút nói lớn */}
          <section aria-label="Nói với MoMo" className="flex flex-col items-center gap-3 pt-1">
            <button
              type="button"
              onClick={toggleMic}
              disabled={isProcessing}
              aria-pressed={isActive}
              aria-busy={isProcessing}
              aria-label={micLabel}
              className="relative w-[116px] h-[116px] rounded-full text-white inline-flex flex-col items-center justify-center gap-1 border-[6px] border-[#F8D6E9] shadow-lg disabled:opacity-60 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-[#EB2F96]"
              style={{ backgroundColor: isActive ? '#D93025' : PINK }}
            >
              {isActive && (
                <span className="absolute -inset-3 rounded-full border-4 border-[#F9C4C0] animate-ping" aria-hidden="true" />
              )}
              <Icon
                name={isProcessing ? 'hourglass_top' : isActive ? 'stop' : 'mic'}
                className="relative text-[44px] material-filled"
              />
            </button>
            <p className="font-title text-[18px]" style={{ color: isActive ? '#D93025' : PINK }} aria-hidden="true">
              {micText}
            </p>
            <p className="font-body text-[15px] text-[#6B666D] text-center">
              Ví dụ: “Chuyển cho Kiên 500 nghìn”
            </p>
          </section>

          <button
            type="button"
            onClick={onSwitchToFull}
            className="self-center h-12 px-5 rounded-full bg-white border border-[#DCD9DF] font-title text-[16px] text-[#3C3840] inline-flex items-center gap-2"
          >
            <Icon name="apps" className="text-[22px]" />
            Giao diện đầy đủ
          </button>
        </main>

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