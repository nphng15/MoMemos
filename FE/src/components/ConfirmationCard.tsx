import type { CSSProperties, ReactNode } from 'react';
import { USER_PROFILE } from '../data/mockData';
import type { ParsedIntent, TransactionRecord } from '../types/assistant';
import { formatCurrencyVND, numberToVietnameseWords } from '../utils/formatters';

interface ConfirmationCardProps {
  intent: ParsedIntent;
  balance: number;
  completedRecord: TransactionRecord | null;
  insufficientBalance: boolean;
  isListeningConfirm: boolean;
  statusMessage?: string;
  liveTranscript?: string;
  onConfirm: () => void;
  onReset: () => void;
  onReplayVoice: () => void;
  onToggleVoiceConfirm: () => void;
  isProcessing?: boolean;
}

// Màu theo màn "Thanh toán an toàn" của app MoMo.
const PINK = '#EB2F96';
const WAVE_BG: CSSProperties = {
  backgroundColor: '#FDEAF3',
  backgroundImage:
    'repeating-linear-gradient(172deg, transparent 0 13px, rgba(255,255,255,.55) 14px 17px, transparent 18px 29px)',
};

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {name}
    </span>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-2 py-2 items-start">
      <span className="font-body text-[15px] text-[#7F7A82]">{label}</span>
      <span className="font-title text-[15px] leading-5 text-right text-[#28252B] tabular-nums">
        {children}
      </span>
    </div>
  );
}

function SummaryCard({ intent }: { intent: ParsedIntent }) {
  const amount = formatCurrencyVND(intent.amount);
  const isBill = intent.action === 'electric_bill' || intent.action === 'water_bill';

  const header = isBill ? (
    <div className="flex items-center gap-2.5">
      <Icon name="receipt_long" className="text-[26px] text-[#2188C8]" />
      <p className="flex-1 min-w-0 font-headline text-[17px] leading-6 text-[#28252B]">
        {intent.recipientName}
      </p>
      <span className="shrink-0 px-2.5 py-1.5 rounded-lg border border-[#E6E3E8] font-label text-[13px] text-[#28252B]">
        Chi tiết ›
      </span>
    </div>
  ) : (
    <div className="flex items-center gap-3">
      <span className="w-12 h-12 shrink-0 rounded-full border border-[#ECE9ED] bg-white inline-flex items-center justify-center">
        <Icon
          name={intent.action === 'topup' ? 'smartphone' : 'person'}
          className="text-[26px]"
        />
      </span>
      <div className="min-w-0">
        <p className="font-headline text-[17px] leading-6 text-[#28252B] uppercase truncate">
          {intent.recipientName}
        </p>
        <p className="font-body text-[15px] leading-5 text-[#3C3840] tabular-nums">
          {intent.action === 'topup' ? 'Nạp tiền điện thoại' : 'Ví MoMo'} -{' '}
          {intent.recipientPhoneOrCode}
        </p>
      </div>
    </div>
  );

  let rows: ReactNode;
  if (isBill) {
    rows = (
      <>
        <Row label="Mã khách hàng">{intent.recipientPhoneOrCode.replace(/^Mã KH:\s*/, '')}</Row>
        <Row label="Tên khách hàng">{USER_PROFILE.displayName}</Row>
        <Row label="Tạm tính">{amount}</Row>
      </>
    );
  } else if (intent.action === 'topup') {
    rows = (
      <>
        <Row label="Số điện thoại">{USER_PROFILE.phone}</Row>
        <Row label="Nhà mạng">{USER_PROFILE.carrier}</Row>
        <Row label="Mệnh giá">{amount}</Row>
        <Row label="Phí giao dịch">Miễn phí</Row>
      </>
    );
  } else {
    rows = (
      <>
        <Row label="Số tiền">{amount}</Row>
        {intent.note && <Row label="Tin nhắn">{intent.note}</Row>}
        <Row label="Phí giao dịch">Miễn phí</Row>
      </>
    );
  }

  return (
    <section
      aria-label="Thông tin giao dịch"
      className="relative bg-white rounded-[20px] border border-[#F0EDF0] shadow-sm px-4 pt-5 pb-2"
    >
      {header}
      <div className="my-3 border-t border-dashed border-[#DDD9DF]" />
      {rows}
    </section>
  );
}

function OfferCard() {
  return (
    <section
      aria-label="Ưu đãi"
      className="bg-white rounded-[20px] border border-[#F0EDF0] px-4 h-14 flex items-center gap-3"
    >
      <Icon name="confirmation_number" className="text-[22px] text-[#F2A91C] material-filled" />
      <span className="font-title text-[16px] text-[#28252B] whitespace-nowrap">Ưu đãi</span>
      <span className="ml-auto font-body text-[13px] text-[#7F7A82] whitespace-nowrap">Chọn hoặc nhập mã</span>
      <Icon name="chevron_right" className="text-[22px] text-[#28252B]" />
    </section>
  );
}

function SourceRow({
  label,
  value,
  icon,
  selected = false,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  selected?: boolean;
}) {
  return (
    <div
      className={`h-[60px] px-3 rounded-2xl border flex items-center gap-3 ${
        selected ? 'border-[#EB2F96] bg-[#FFF6FA]' : 'border-[#DCD9DF] bg-white'
      }`}
    >
      {icon}
      <div className="flex-1 min-w-0">
        <p className="font-body text-[13px] leading-4 text-[#8C858D]">{label}</p>
        <p className="font-title text-[15px] leading-5 text-[#28252B] tabular-nums">{value}</p>
      </div>
      <span
        className={`w-[22px] h-[22px] rounded-full ${
          selected ? 'border-[6px] border-[#EB2F96]' : 'border-2 border-[#96929A]'
        }`}
        aria-hidden="true"
      />
    </div>
  );
}

function SourcesCard({ balance }: { balance: number }) {
  return (
    <section aria-label="Nguồn tiền" className="bg-white rounded-[20px] border border-[#F0EDF0] p-4">
      <h3 className="flex items-center gap-2 mb-3 font-headline text-[17px] text-[#28252B]">
        Trả ngay <Icon name="visibility" className="text-[22px]" />
      </h3>
      <div className="flex flex-col gap-2">
        <SourceRow
          label="Ví MoMo"
          value={formatCurrencyVND(balance)}
          selected
          icon={
            <span className="w-8 h-8 rounded-full bg-[#D82D8B] text-white font-display text-[11px] leading-[10px] inline-flex items-center justify-center text-center">
              mo
              <br />
              mo
            </span>
          }
        />
        <SourceRow
          label="VCB"
          value="734.280đ"
          icon={<Icon name="account_balance" className="text-[26px] text-[#168C58] w-8 text-center" />}
        />
        <div className="h-[56px] px-3 rounded-2xl border border-[#DCD9DF] flex items-center gap-3">
          <Icon name="add_box" className="text-[26px] text-[#EB2F96]" />
          <span className="flex-1 font-title text-[15px] text-[#28252B] whitespace-nowrap">Ngân hàng liên kết</span>
          <span className="font-label text-[12px] text-[#8C858D]">+37</span>
          <Icon name="chevron_right" className="text-[22px]" />
        </div>
      </div>
    </section>
  );
}

/** Thanh điều khiển giọng nói đặt ngay trên nút Xác nhận. */
function VoiceDock({
  liveTranscript = '',
  isListening,
  isProcessing,
  disabled,
  statusMessage,
  onToggle,
  onReplay,
}: {
  liveTranscript?: string;
  isListening: boolean;
  isProcessing: boolean;
  disabled: boolean;
  statusMessage?: string;
  onToggle: () => void;
  onReplay: () => void;
}) {
  const micLabel = isProcessing
    ? 'Đang xử lý...'
    : isListening
      ? 'Bấm để dừng'
      : 'Nói "Đúng rồi" để xác nhận';
  const hint = isProcessing
    ? 'Đang xử lý, vui lòng chờ…'
    : isListening
      ? 'Đang nghe… nói xong bấm lần nữa'
      : 'Nói "Đúng rồi" để trả, "Hủy" để làm lại';

  return (
    <div
      className="flex items-center gap-3 rounded-2xl border border-[#F3C6DD] bg-[#FFF5FA] px-3 py-2.5"
      aria-label="Điều khiển giọng nói"
    >
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled || isProcessing}
        aria-pressed={isListening}
        aria-busy={isProcessing}
        aria-label={micLabel}
        className={`relative w-14 h-14 shrink-0 rounded-full text-white inline-flex items-center justify-center shadow-md transition-colors disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EB2F96] ${
          isListening ? 'bg-light-error' : 'bg-[#EB2F96] hover:bg-[#D2257F]'
        }`}
      >
        {isListening && (
          <span className="absolute inset-0 rounded-full bg-light-error/40 animate-ping" aria-hidden="true" />
        )}
        <Icon
          name={isProcessing ? 'hourglass_top' : isListening ? 'stop' : 'mic'}
          className="relative text-[28px] material-filled"
        />
      </button>
      <div className="flex-1 min-w-0" aria-live="polite">
        {(isListening || isProcessing) && liveTranscript ? (
          <p className="font-headline text-[17px] leading-6 text-[#28252B] line-clamp-2">“{liveTranscript}”</p>
        ) : (
          <p className="font-title text-[15px] leading-5 text-[#9F1768]">{hint}</p>
        )}
        {statusMessage && !isListening && !isProcessing && (
          <p className="font-body text-[12px] leading-4 text-[#6E626A] truncate">{statusMessage}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onReplay}
        aria-label="Đọc lại thông tin giao dịch"
        className="w-10 h-10 shrink-0 rounded-full bg-white border border-[#F0D3E2] text-[#9F1768] inline-flex items-center justify-center"
      >
        <Icon name="volume_up" className="text-[20px]" />
      </button>
    </div>
  );
}

export function ConfirmationCard({
  intent,
  balance,
  completedRecord,
  insufficientBalance,
  isListeningConfirm,
  statusMessage,
  liveTranscript = '',
  onConfirm,
  onReset,
  onReplayVoice,
  onToggleVoiceConfirm,
  isProcessing = false,
}: ConfirmationCardProps) {
  const total = formatCurrencyVND(intent.amount);

  return (
    <div className="min-h-screen w-full bg-light-surface-container flex items-center justify-center p-0 sm:p-4">
      <div className="page-in relative w-full max-w-[412px] h-[100dvh] sm:h-[892px] sm:max-h-[calc(100dvh-2rem)] bg-[#F3F3F7] sm:rounded-[28px] sm:border sm:border-light-outline-variant sm:shadow-xl flex flex-col overflow-hidden">
        <header className="shrink-0 px-4 pt-4 pb-5" style={WAVE_BG}>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onReset}
              aria-label="Quay lại"
              className="w-10 h-10 rounded-full bg-white border border-[#E9DFE5] inline-flex items-center justify-center"
            >
              <Icon name="arrow_back" className="text-[22px] text-[#28252B]" />
            </button>
            <h1 className="font-headline text-[20px] text-[#28252B]">Thanh toán an toàn</h1>
          </div>
          {/* Giữ tên cũ cho trình đọc màn hình và test E2E. */}
          <h2 id="confirm-heading" className="sr-only">
            Xác nhận giao dịch
          </h2>
        </header>

        <main
          aria-labelledby="confirm-heading"
          className="flex-1 min-h-0 overflow-y-auto px-3 -mt-2 pb-4 flex flex-col gap-3 [&>*]:shrink-0"
        >
          <SummaryCard intent={intent} />

          {completedRecord ? (
            <div
              role="status"
              aria-live="polite"
              className="bg-light-secondary-container border border-light-secondary rounded-[20px] p-4 flex items-center gap-3"
            >
              <Icon name="check_circle" className="material-filled text-light-secondary text-[32px]" />
              <div>
                <p className="font-headline text-[17px] text-light-on-secondary-container">
                  Đã hoàn tất giao dịch!
                </p>
                <p className="font-body text-[14px] text-light-on-secondary-container">
                  Đã thực hiện {formatCurrencyVND(completedRecord.intent.amount)} —{' '}
                  {completedRecord.intent.recipientName}.
                </p>
              </div>
            </div>
          ) : (
            <OfferCard />
          )}

          <SourcesCard balance={completedRecord ? completedRecord.newBalance : balance} />
        </main>

        <footer className="shrink-0 bg-white border-t border-[#E9E6EB] px-3 pt-3 pb-4 flex flex-col gap-3 shadow-[0_-5px_18px_rgba(41,33,45,0.05)]">
          {completedRecord ? (
            <button
              type="button"
              onClick={onReset}
              className="h-14 w-full rounded-2xl text-white font-headline text-[18px] inline-flex items-center justify-center gap-2"
              style={{ backgroundColor: PINK }}
            >
              <Icon name="home" className="text-[22px]" />
              Làm giao dịch khác
            </button>
          ) : (
            <>
              {insufficientBalance ? (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-[#F2D766] bg-[#FFFBEA] px-3 py-2.5 font-body text-[13px] text-[#5B554C]"
                >
                  <Icon name="warning" className="text-[20px] text-[#DF5434]" />
                  Số dư Ví MoMo không đủ cho giao dịch này. Vui lòng chọn số tiền nhỏ hơn.
                </div>
              ) : (
                <VoiceDock
                  liveTranscript={liveTranscript}
                  isListening={isListeningConfirm}
                  isProcessing={isProcessing}
                  disabled={insufficientBalance}
                  statusMessage={statusMessage}
                  onToggle={onToggleVoiceConfirm}
                  onReplay={onReplayVoice}
                />
              )}

              <div className="flex items-end justify-between">
                <div>
                  <p className="font-body text-[15px] text-[#6C666E]">Tổng tiền</p>
                  <p className="font-body text-[12px] text-[#8C858D]">
                    ({numberToVietnameseWords(intent.amount)})
                  </p>
                </div>
                <p className="font-display text-[28px] leading-8 text-[#28252B] tabular-nums">{total}</p>
              </div>

              <button
                type="button"
                onClick={onConfirm}
                disabled={insufficientBalance}
                className="h-14 w-full rounded-2xl text-white font-headline text-[19px] inline-flex items-center justify-center gap-2 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EB2F96]"
                style={{ backgroundColor: PINK }}
              >
                <Icon name="lock" className="text-[22px]" />
                Xác nhận
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}