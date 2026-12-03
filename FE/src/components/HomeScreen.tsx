import type { CSSProperties, ReactNode } from 'react';
import { DEMO_VOICE_PHRASES, QUICK_SUGGESTIONS } from '../data/mockData';
import { formatCurrencyVND } from '../utils/formatters';
import { DeviceStatusBar } from './DeviceStatusBar';

interface HomeScreenProps {
  balance: number;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  isListening: boolean;
  isStarting: boolean;
  isProcessing: boolean;
  speechRecognitionSupported: boolean;
  statusMessage: string;
  speechError: string | null;
  /** Hiện bảng trợ lý (đang nghe, đang xử lý, hoặc có câu trả lời/hỏi lại). */
  showVoicePanel: boolean;
  /** Chữ nghe được trong lúc đang nói. */
  liveTranscript?: string;
  onStartListening: () => void;
  onStopListening: () => void;
  onDismissVoice: () => void;
  /** Chạy một câu lệnh có sẵn (từ ô dịch vụ hoặc câu mẫu). */
  onCommand: (command: string) => void;
  /** Chuyển sang giao diện tối giản. */
  onSwitchToSimple?: () => void;
  /** Mở màn Chuyển tiền. */
  onOpenTransfer?: () => void;
}

const PINK = '#EB2F96';
const GREEN_WAVE: CSSProperties = {
  backgroundColor: '#D6F48A',
  backgroundImage:
    'repeating-linear-gradient(172deg, transparent 0 14px, rgba(255,255,255,.28) 15px 18px, transparent 19px 31px), linear-gradient(115deg, #DCFA9A, #C8EC6A)',
};

const commandOf = (id: string) => QUICK_SUGGESTIONS.find((s) => s.id === id)!;

export function Icon({ name, className = '', style }: { name: string; className?: string; style?: CSSProperties }) {
  return (
    <span className={`material-symbols-outlined ${className}`} style={style} aria-hidden="true">
      {name}
    </span>
  );
}

interface ServiceItem {
  label: string;
  icon: string;
  color: string;
  suggestionId?: string;
}

const SERVICES: ServiceItem[] = [
  { label: 'Chuyển tiền', icon: 'currency_exchange', color: '#E6324F', suggestionId: 'sug-transfer' },
  { label: 'Chuyển tiền Ngân hàng', icon: 'account_balance', color: '#188BD0' },
  { label: 'Thanh toán hóa đơn', icon: 'receipt_long', color: '#20B7A8', suggestionId: 'sug-electric' },
  { label: 'Nạp tiền điện thoại', icon: 'phone_iphone', color: '#168DD0', suggestionId: 'sug-topup' },
  { label: 'Quỹ', icon: 'groups', color: '#D93B9C' },
  { label: 'Túi Thần Tài', icon: 'savings', color: '#F08A12' },
  { label: 'Ví Trả Sau', icon: 'credit_card', color: '#CF328B' },
  { label: 'Thanh toán khoản vay', icon: 'house', color: '#DF8718' },
  { label: 'Mua vé xem phim', icon: 'movie', color: '#75842D' },
  { label: 'Du lịch - Đi lại', icon: 'luggage', color: '#168BD0' },
  { label: 'Xem thêm dịch vụ', icon: 'apps', color: '#A9ADB1' },
];

const RECOMMENDS: ServiceItem[] = [
  { label: 'Quản lý chi tiêu', icon: 'account_balance_wallet', color: '#21B8AE' },
  { label: 'Tra cứu phạt nguội', icon: 'traffic', color: '#168BD0' },
  { label: 'Chứng Khoán', icon: 'show_chart', color: '#52A8CC' },
  { label: 'Vay Nhanh', icon: 'payments', color: '#E79318' },
  { label: 'Nộp phạt giao thông', icon: 'local_police', color: '#168BD0' },
];

function ServiceTile({
  item,
  onCommand,
  onOpenTransfer,
}: {
  item: ServiceItem;
  onCommand: (c: string) => void;
  onOpenTransfer?: () => void;
}) {
  const body = (
    <>
      <Icon name={item.icon} className="text-[34px]" style={{ color: item.color }} />
      <span className="font-body text-[13px] leading-4 text-[#28252B] text-center">{item.label}</span>
    </>
  );
  if (!item.suggestionId) {
    return <div className="flex flex-col items-center gap-1.5 min-w-0">{body}</div>;
  }
  const suggestion = commandOf(item.suggestionId);
  return (
    <button
      type="button"
      onClick={() =>
        item.suggestionId === 'sug-transfer' && onOpenTransfer
          ? onOpenTransfer()
          : onCommand(suggestion.command)
      }
      aria-label={`${suggestion.title} — ${suggestion.subtitle}`}
      className="flex flex-col items-center gap-1.5 min-w-0 rounded-xl py-1 active:bg-[#FFF0F7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#EB2F96]"
    >
      {body}
    </button>
  );
}

function Shortcut({ icon, label }: { icon: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="w-[52px] h-[52px] rounded-2xl bg-white inline-flex items-center justify-center shadow-sm">
        <Icon name={icon} className="text-[28px]" style={{ color: PINK }} />
      </span>
      <span className="font-title text-[12.5px] leading-4 text-[#1F1D22] text-center whitespace-nowrap">{label}</span>
    </div>
  );
}

function NavItem({ icon, label, active = false }: { icon: string; label: string; active?: boolean }) {
  return (
    <div className="flex flex-col items-center justify-end gap-0.5 pb-1">
      <Icon name={icon} className="text-[26px]" style={{ color: active ? PINK : '#9DA1A4' }} />
      <span className="font-body text-[11px] whitespace-nowrap" style={{ color: active ? PINK : '#9DA1A4' }}>
        {label}
      </span>
    </div>
  );
}

export function VoicePanel({
  liveTranscript = '',
  isListening,
  isProcessing,
  statusMessage,
  speechError,
  voiceEnabled,
  speechRecognitionSupported,
  onToggleMic,
  onToggleVoice,
  onClose,
  onCommand,
}: {
  liveTranscript?: string;
  isListening: boolean;
  isProcessing: boolean;
  statusMessage: string;
  speechError: string | null;
  voiceEnabled: boolean;
  speechRecognitionSupported: boolean;
  onToggleMic: () => void;
  onToggleVoice: () => void;
  onClose: () => void;
  onCommand: (c: string) => void;
}) {
  const title = isProcessing ? 'Đang xử lý…' : isListening ? 'Đang nghe…' : 'Trợ lý MoMo';
  return (
    <div
      role="dialog"
      aria-label="Trợ lý giọng nói"
      className="absolute inset-x-0 bottom-0 z-20 rounded-t-[28px] bg-white px-5 pt-3 pb-6 shadow-[0_-10px_30px_rgba(41,33,45,0.18)]"
    >
      <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#E3DFE5]" />
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onToggleVoice}
          aria-pressed={voiceEnabled}
          aria-label="Bật hoặc tắt giọng đọc hỗ trợ"
          className="w-10 h-10 rounded-full bg-[#FFF0F7] text-[#9F1768] inline-flex items-center justify-center"
        >
          <Icon name={voiceEnabled ? 'volume_up' : 'volume_off'} className="text-[22px]" />
        </button>
        <p className="font-headline text-[18px] text-[#28252B]">{title}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng trợ lý"
          className="w-10 h-10 rounded-full bg-[#F3F3F7] text-[#28252B] inline-flex items-center justify-center"
        >
          <Icon name="close" className="text-[22px]" />
        </button>
      </div>

      {(isListening || isProcessing) && liveTranscript && !speechError ? (
        <p
          className="mt-4 min-h-12 text-center font-headline text-[24px] leading-8 text-[#28252B] break-words"
          aria-live="polite"
        >
          “{liveTranscript}
          {isListening && (
            <span className="inline-block w-[3px] h-6 ml-0.5 align-middle bg-[#EB2F96] animate-pulse" aria-hidden="true" />
          )}
          ”
        </p>
      ) : (
        <p
          className="mt-4 min-h-12 text-center font-body text-[17px] leading-6 text-[#3C3840]"
          aria-live="polite"
        >
          {speechError ?? statusMessage}
        </p>
      )}

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={onToggleMic}
          disabled={isProcessing}
          aria-pressed={isListening}
          aria-label={isListening ? 'Nói xong, dừng nghe' : 'Nói tiếp'}
          className="relative w-[84px] h-[84px] rounded-full text-white inline-flex items-center justify-center shadow-lg disabled:opacity-60"
          style={{ backgroundColor: isListening ? '#D93025' : PINK }}
        >
          {isListening && (
            <span className="absolute -inset-2 rounded-full border-4 border-[#F9C4C0] animate-ping" aria-hidden="true" />
          )}
          <Icon
            name={isProcessing ? 'hourglass_top' : isListening ? 'stop' : 'mic'}
            className="relative text-[40px] material-filled"
          />
        </button>
      </div>
      <p className="mt-2 text-center font-label text-[13px] text-[#8C858D]">
        {isListening ? 'Nói xong, bấm nút để dừng' : 'Bấm mic để nói tiếp'}
      </p>

      {!speechRecognitionSupported && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {DEMO_VOICE_PHRASES.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => onCommand(phrase)}
              className="px-3 py-1.5 rounded-full border border-[#F3C6DD] bg-[#FFF5FA] font-label text-[12px] text-[#9F1768]"
            >
              “{phrase}”
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Thanh điều hướng dưới của app MoMo (chỉ hiển thị). */
export function MomoBottomNav() {
  return (
      <nav
        aria-label="Điều hướng chính"
        className="relative shrink-0 h-[80px] grid grid-cols-5 px-1 pb-1.5"
        style={{ background: 'linear-gradient(to bottom, transparent 20px, #fff 20px)' }}
      >
        {/* Đường kẻ trên của thanh, đi qua giữa nút QR. */}
        <span aria-hidden="true" className="absolute inset-x-0 top-[20px] h-px bg-[#E6E1E8]" />
        <NavItem icon="home" label="MoMo" active />
        <NavItem icon="redeem" label="Ưu đãi" />
        <div className="relative flex flex-col items-center justify-end pb-1">
          <span className="w-[60px] h-[60px] rounded-full border-4 border-[#F8D6E9] text-white inline-flex items-center justify-center shadow" style={{ backgroundColor: PINK }}>
            <Icon name="qr_code_scanner" className="text-[28px]" />
          </span>
          <span className="mt-0.5 px-1.5 rounded-full text-white font-label text-[10px] whitespace-nowrap" style={{ backgroundColor: PINK }}>
            Mã QR MoMo
          </span>
        </div>
        <NavItem icon="receipt_long" label="Giao dịch" />
        <NavItem icon="person" label="Tôi" />
      </nav>
  );
}

export function HomeScreen({
  balance,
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
  onSwitchToSimple,
  onOpenTransfer,
}: HomeScreenProps) {
  const isActive = isListening || isStarting;
  const toggleMic = () => {
    if (isProcessing) return;
    if (isActive) onStopListening();
    else onStartListening();
  };
  const micLabel = isProcessing ? 'Đang xử lý...' : isActive ? 'Bấm để dừng' : 'Bấm để nói';

  const shell = (children: ReactNode) => (
    <div className="min-h-screen w-full bg-light-surface-container flex items-center justify-center p-0 sm:p-4">
      <div className="page-in relative w-full max-w-[412px] sm:max-w-[436px] h-[100dvh] sm:h-[916px] sm:max-h-[calc(100dvh-2rem)] bg-white device-frame flex flex-col overflow-hidden">
        <DeviceStatusBar />
        {children}
      </div>
    </div>
  );

  return shell(
    <>
      <main className="flex-1 min-h-0 overflow-y-auto pb-4 [scrollbar-width:none]">
        {/* Phần đầu nền xanh */}
        <div className="px-4 pt-4 sm:pt-12 pb-14" style={GREEN_WAVE}>
          <div className="flex items-center gap-2.5">
            <div className="flex-1 min-w-0 h-[52px] rounded-full bg-white pl-4 pr-1.5 flex items-center gap-2 shadow-sm">
              <Icon name="search" className="text-[24px]" style={{ color: PINK }} />
              <span className="flex-1 min-w-0 truncate font-body text-[14px] text-[#625F65]">
                {isActive ? 'Đang nghe…' : 'Trợ lý MoMo'}
              </span>
              <button
                type="button"
                onClick={toggleMic}
                disabled={isProcessing}
                aria-pressed={isActive}
                aria-busy={isProcessing}
                aria-label={micLabel}
                className="w-10 h-10 shrink-0 rounded-full text-white inline-flex items-center justify-center disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EB2F96]"
                style={{ backgroundColor: isActive ? '#D93025' : PINK }}
              >
                <Icon
                  name={isProcessing ? 'hourglass_top' : isActive ? 'stop' : 'mic'}
                  className="text-[22px] material-filled"
                />
              </button>
            </div>
            <span className="relative w-11 h-11 shrink-0 rounded-full bg-[#536B23] text-white inline-flex items-center justify-center">
              <Icon name="notifications" className="text-[24px]" />
              <span className="absolute -top-1.5 -right-1 min-w-5 h-5 px-1 rounded-full border-2 border-white bg-[#ED3566] text-[11px] font-bold leading-4 text-center">
                44
              </span>
            </span>
            <span className="w-11 h-11 shrink-0 rounded-full bg-[#536B23] text-white inline-flex items-center justify-center">
              <Icon name="chat" className="text-[22px]" />
            </span>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-1">
            <Shortcut icon="login" label="Nạp/Rút" />
            <Shortcut icon="currency_exchange" label="Nhận tiền" />
            <Shortcut icon="qr_code_2" label="QR Thanh toán" />
            <Shortcut icon="wallet" label="Ví tiện ích" />
          </div>
        </div>

        {/* Thẻ ví */}
        <section aria-label="Ví và tài chính" className="mx-3 -mt-10 rounded-[22px] bg-white shadow-[0_8px_24px_rgba(41,33,45,0.10)] p-3">
          <div className="flex items-start">
            <Icon name="visibility" className="text-[24px] text-[#28252B] mt-3 mr-2" />
            <div className="flex-[1.25] min-w-0 px-2 border-r border-[#E4E1E5]">
              <p className="font-body text-[13px] text-[#6B666D]">Ví MoMo</p>
              <p className="font-headline text-[16px] whitespace-nowrap text-[#28252B] tabular-nums" aria-live="polite">
                {formatCurrencyVND(balance)}
              </p>
            </div>
            <div className="flex-1 min-w-0 px-2 border-r border-[#E4E1E5]">
              <p className="font-body text-[13px] text-[#6B666D] truncate">Ví Trả Sau</p>
              <p className="font-title text-[13px] truncate" style={{ color: PINK }}>Dự phòng 10Tr</p>
            </div>
            <div className="flex-1 min-w-0 px-2">
              <p className="font-body text-[13px] text-[#6B666D] truncate">Túi Thần Tài</p>
              <p className="font-title text-[13px] text-[#E8842C] truncate">Mở Túi ngay</p>
            </div>
          </div>
          <div className="mt-3 h-11 rounded-xl bg-[#F0F6FF] px-3 flex items-center gap-2 text-[#1681CE]">
            <Icon name="volunteer_activism" className="text-[22px]" />
            <span className="flex-1 min-w-0 truncate font-title text-[14px]">Trung Tâm Tài Chính của bạn</span>
            <Icon name="chevron_right" className="text-[22px]" />
          </div>
        </section>

        {onSwitchToSimple && (
          <div className="mt-4 px-3 flex justify-end">
            <button
              type="button"
              onClick={onSwitchToSimple}
              className="h-10 px-4 rounded-full border-2 font-title text-[14px] inline-flex items-center gap-1.5"
              style={{ borderColor: PINK, color: PINK }}
            >
              <Icon name="text_increase" className="text-[20px]" />
              Giao diện tối giản
            </button>
          </div>
        )}

        {/* Lưới dịch vụ */}
        <section aria-label="Dịch vụ" className="mt-5 px-3 grid grid-cols-4 gap-x-1 gap-y-4">
          {SERVICES.map((item) => (
            <ServiceTile key={item.label} item={item} onCommand={onCommand} onOpenTransfer={onOpenTransfer} />
          ))}
        </section>

        <h2 className="mt-6 px-4 font-headline text-[20px] text-[#28252B]">MoMo đề xuất</h2>
        <div className="mt-3 px-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {RECOMMENDS.map((item) => (
            <div key={item.label} className="w-[84px] shrink-0 flex flex-col items-center gap-1.5">
              <Icon name={item.icon} className="text-[34px]" style={{ color: item.color }} />
              <span className="font-body text-[12px] leading-4 text-[#37333A] text-center">{item.label}</span>
            </div>
          ))}
        </div>
      </main>

      {/* Thanh điều hướng dưới */}
      <MomoBottomNav />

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
    </>
  );
}