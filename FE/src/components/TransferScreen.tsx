import { useState, type CSSProperties } from 'react';
import { MOCK_CONTACTS } from '../data/mockData';
import type { Contact } from '../types/assistant';
import { Icon, VoicePanel } from './HomeScreen';

interface TransferScreenProps {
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
  /** Đã chọn người nhận, người dùng muốn nói số tiền. */
  onSpeakAmountFor: (contact: Contact) => void;
  /** Chỉ dùng cho test/preview: mở sẵn bảng chọn số tiền. */
  initialRecipientId?: string;
}

const PINK = '#EB2F96';
const PINK_WAVE: CSSProperties = {
  backgroundColor: '#FBE3EF',
  backgroundImage:
    'repeating-linear-gradient(172deg, transparent 0 14px, rgba(255,255,255,.45) 15px 18px, transparent 19px 31px)',
};

/** Câu lệnh dùng chữ quen thuộc để bộ hiểu lệnh xử lý giống khi nói. */
const QUICK_AMOUNTS = [
  { label: '100.000đ', spoken: '100 ngàn' },
  { label: '200.000đ', spoken: '200 ngàn' },
  { label: '500.000đ', spoken: '500 ngàn' },
  { label: '1.000.000đ', spoken: '1 triệu' },
];

const BANKS = [
  { name: 'MBBank', short: 'MB', color: '#1C3F94' },
  { name: 'Vietcombank', short: 'VCB', color: '#168C58' },
  { name: 'Techcombank', short: 'TCB', color: '#E3262B' },
  { name: 'BIDV', short: 'BIDV', color: '#1A6E73' },
  { name: 'VietinBank', short: 'CTG', color: '#0B4EA2' },
];

// Dữ liệu minh họa, không phải người dùng thật.
const RECENT = [
  { name: 'Nguyễn Thị Mai', sub: 'Ví MoMo', initials: 'NM', color: '#D93B9C' },
  { name: 'TRAN VAN BINH', sub: 'Vietcombank - ***1234', initials: 'VCB', color: '#168C58' },
  { name: 'LE THI HOA', sub: 'TPBank - ***5678', initials: 'TP', color: '#6A2C91' },
  { name: 'Phạm Quốc Huy', sub: 'Ví MoMo', initials: 'PH', color: '#168BD0' },
];

function Avatar({ text, color, size = 48 }: { text: string; color: string; size?: number }) {
  return (
    <span
      className="shrink-0 rounded-full border border-[#ECE9ED] bg-white inline-flex items-center justify-center font-headline text-[13px]"
      style={{ width: size, height: size, color }}
      aria-hidden="true"
    >
      {text}
    </span>
  );
}

export function TransferScreen(props: TransferScreenProps) {
  const {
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
    onSpeakAmountFor,
    initialRecipientId,
  } = props;

  const [recipient, setRecipient] = useState<Contact | null>(
    () => MOCK_CONTACTS.find((c) => c.id === initialRecipientId) ?? null
  );

  const isActive = isListening || isStarting;
  const toggleMic = () => {
    if (isProcessing) return;
    if (isActive) onStopListening();
    else onStartListening();
  };

  return (
    <div className="min-h-screen w-full bg-light-surface-container flex items-center justify-center p-0 sm:p-4">
      <div className="page-in relative w-full max-w-[412px] h-[100dvh] sm:h-[892px] sm:max-h-[calc(100dvh-2rem)] bg-[#F3F3F7] sm:rounded-[28px] sm:border sm:border-light-outline-variant sm:shadow-xl flex flex-col overflow-hidden">
        <main className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:none]">
          {/* Đầu trang hồng */}
          <div className="px-4 pt-4 pb-5" style={PINK_WAVE}>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                aria-label="Quay lại"
                className="w-10 h-10 rounded-full bg-white border border-[#E9DFE5] inline-flex items-center justify-center"
              >
                <Icon name="arrow_back" className="text-[22px] text-[#28252B]" />
              </button>
              <h1 className="flex-1 font-headline text-[20px] text-[#28252B]">Chuyển tiền</h1>
              <span className="h-10 px-3 rounded-full bg-white border border-[#E9DFE5] inline-flex items-center gap-2 text-[#28252B]">
                <Icon name="support_agent" className="text-[22px]" />
                <span className="h-5 w-px bg-[#DDD]" />
                <Icon name="home" className="text-[22px]" />
              </span>
            </div>
            <div className="mt-4 flex items-center gap-2.5">
              <div className="flex-1 min-w-0 h-[52px] rounded-full bg-white px-4 flex items-center gap-2">
                <Icon name="search" className="text-[22px] text-[#625F65]" />
                <span className="flex-1 min-w-0 truncate font-body text-[15px] text-[#8A8590]">Nhập SĐT/STK tại đây</span>
                <span className="h-9 px-3 rounded-full bg-[#FDEAF3] inline-flex items-center gap-1 font-title text-[14px]" style={{ color: PINK }}>
                  <Icon name="content_paste" className="text-[18px]" />
                  Dán
                </span>
              </div>
              <span className="w-[52px] h-[52px] rounded-full bg-white inline-flex items-center justify-center text-[#28252B]">
                <Icon name="add_photo_alternate" className="text-[24px]" />
              </span>
            </div>
          </div>

          {/* Gia đình — đặt trước để người lớn tuổi thấy ngay */}
          <section aria-labelledby="family-heading" className="bg-white rounded-t-[22px] -mt-2 px-4 pt-4 pb-3">
            <div className="flex items-center justify-between">
              <h2 id="family-heading" className="font-headline text-[19px] text-[#28252B]">Gia đình</h2>
              <button
                type="button"
                onClick={toggleMic}
                disabled={isProcessing}
                aria-label={isActive ? 'Bấm để dừng' : 'Bấm để nói'}
                className="h-10 px-4 rounded-full text-white inline-flex items-center gap-1.5 font-title text-[14px] disabled:opacity-60"
                style={{ backgroundColor: isActive ? '#D93025' : PINK }}
              >
                <Icon name={isActive ? 'stop' : 'mic'} className="text-[20px] material-filled" />
                {isActive ? 'Dừng' : 'Nói'}
              </button>
            </div>
            <ul className="mt-2 flex flex-col">
              {MOCK_CONTACTS.map((contact) => (
                <li key={contact.id}>
                  <button
                    type="button"
                    onClick={() => setRecipient(contact)}
                    className="w-full min-h-[68px] py-2 flex items-center gap-3 text-left border-b border-[#F0EDF0] last:border-0"
                  >
                    <span className="w-12 h-12 shrink-0 rounded-full bg-[#FDEAF3] inline-flex items-center justify-center text-[26px]" aria-hidden="true">
                      {contact.avatarEmoji}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-title text-[17px] leading-6 text-[#28252B] truncate">{contact.name}</span>
                      <span className="block font-body text-[14px] text-[#7F7A82] tabular-nums">
                        {contact.relationship} • {contact.phone}
                      </span>
                    </span>
                    <Icon name="chevron_right" className="text-[24px] text-[#B5B0B8]" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Chuyển tiền đến */}
          <section className="bg-white mt-2 px-4 pt-4 pb-4">
            <h2 className="font-headline text-[18px] text-[#28252B]">Chuyển tiền đến</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="h-14 rounded-2xl border border-[#F6C6DF] bg-[#FDEAF3] px-3 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-[#A50064] text-white text-[10px] leading-[9px] font-bold inline-flex items-center justify-center text-center">mo<br />mo</span>
                <span className="flex-1 font-title text-[15px] text-[#28252B] whitespace-nowrap">Ví MoMo khác</span>
                <Icon name="chevron_right" className="text-[20px]" />
              </div>
              <div className="h-14 rounded-2xl border border-[#BBD8F5] bg-[#E6F1FC] px-3 flex items-center gap-2">
                <Icon name="account_balance" className="text-[26px] text-[#1681CE]" />
                <span className="flex-1 font-title text-[15px] text-[#28252B]">Ngân hàng</span>
                <Icon name="chevron_right" className="text-[20px]" />
              </div>
            </div>
            <div className="mt-4 flex gap-2 overflow-x-auto [scrollbar-width:none]">
              {BANKS.map((bank) => (
                <div key={bank.name} className="shrink-0 w-[80px] flex flex-col items-center gap-1.5">
                  <Avatar text={bank.short} color={bank.color} />
                  <span className="font-body text-[12px] text-[#4A464D] whitespace-nowrap">{bank.name}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Chọn chuyển nhanh (minh họa) */}
          <section className="bg-white mt-2 px-4 pt-4 pb-6">
            <h2 className="font-headline text-[18px] text-[#28252B]">Chọn chuyển nhanh</h2>
            <ul className="mt-2">
              {RECENT.map((item) => (
                <li key={item.name} className="min-h-[68px] py-2 flex items-center gap-3 border-b border-[#F0EDF0] last:border-0">
                  <Avatar text={item.initials} color={item.color} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-title text-[16px] text-[#28252B] truncate">{item.name}</span>
                    <span className="block font-body text-[13px] text-[#7F7A82]">{item.sub}</span>
                  </span>
                  <Icon name="history" className="text-[26px] text-[#8C858D]" />
                </li>
              ))}
            </ul>
          </section>
        </main>

        <nav aria-label="Điều hướng chuyển tiền" className="shrink-0 h-[68px] grid grid-cols-2 bg-white border-t border-[#EEEAF0]">
          <div className="flex flex-col items-center justify-center gap-0.5 border-t-2" style={{ borderColor: PINK, color: PINK }}>
            <Icon name="currency_exchange" className="text-[24px]" />
            <span className="font-body text-[12px]">Chuyển tiền</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 text-[#9DA1A4]">
            <Icon name="workspace_premium" className="text-[24px]" />
            <span className="font-body text-[12px]">Tôi</span>
          </div>
        </nav>

        {/* Bảng chọn số tiền sau khi chọn người thân */}
        {recipient && !showVoicePanel && (
          <>
            <div className="absolute inset-0 z-10 bg-black/25" aria-hidden="true" onClick={() => setRecipient(null)} />
            <div
              role="dialog"
              aria-label={`Chọn số tiền chuyển cho ${recipient.name}`}
              className="absolute inset-x-0 bottom-0 z-20 rounded-t-[28px] bg-white px-5 pt-3 pb-6 shadow-[0_-10px_30px_rgba(41,33,45,0.18)]"
            >
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#E3DFE5]" />
              <div className="flex items-center gap-3">
                <span className="w-12 h-12 rounded-full bg-[#FDEAF3] inline-flex items-center justify-center text-[26px]" aria-hidden="true">
                  {recipient.avatarEmoji}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-body text-[14px] text-[#7F7A82]">Chuyển cho</p>
                  <p className="font-headline text-[19px] text-[#28252B] truncate">{recipient.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setRecipient(null)}
                  aria-label="Đóng"
                  className="w-10 h-10 rounded-full bg-[#F3F3F7] inline-flex items-center justify-center"
                >
                  <Icon name="close" className="text-[22px]" />
                </button>
              </div>
              <p className="mt-4 font-title text-[17px] text-[#28252B]">Chọn số tiền muốn chuyển</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {QUICK_AMOUNTS.map((amount) => (
                  <button
                    key={amount.label}
                    type="button"
                    onClick={() => onCommand(`Chuyển cho ${recipient.name} ${amount.spoken}`)}
                    className="h-16 rounded-2xl border-2 font-headline text-[20px] tabular-nums active:scale-[0.98]"
                    style={{ borderColor: '#F3C6DD', color: '#9F1768', backgroundColor: '#FFF5FA' }}
                  >
                    {amount.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  onSpeakAmountFor(recipient);
                  setRecipient(null);
                }}
                className="mt-3 h-14 w-full rounded-2xl text-white font-headline text-[17px] inline-flex items-center justify-center gap-2"
                style={{ backgroundColor: PINK }}
              >
                <Icon name="mic" className="text-[24px] material-filled" />
                Nói số tiền
              </button>
            </div>
          </>
        )}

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