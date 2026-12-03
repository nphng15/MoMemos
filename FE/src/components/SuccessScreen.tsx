import type { CSSProperties, ReactNode } from 'react';
import type { TransactionRecord } from '../types/assistant';
import { formatCurrencyVND } from '../utils/formatters';
import { Icon } from './HomeScreen';
import { DeviceStatusBar } from './DeviceStatusBar';

interface SuccessScreenProps {
  record: TransactionRecord;
  /** Tên người gửi (chủ ví). */
  senderName: string;
  onHome: () => void;
  /** Mở lại màn Chuyển tiền để chuyển tiếp. */
  onTransferMore: () => void;
  /** Đọc lại kết quả giao dịch. */
  onReplay: () => void;
}

const PINK = '#EB2F96';
const PINK_WAVE: CSSProperties = {
  backgroundColor: '#FDF0F6',
  backgroundImage:
    'repeating-linear-gradient(172deg, transparent 0 14px, rgba(255,255,255,.6) 15px 18px, transparent 19px 31px)',
};

function Party({ label, avatar, name, sub }: { label: string; avatar: ReactNode; name: string; sub: string }) {
  return (
    <div>
      <p className="font-body text-[14px] text-[#7F7A82]">{label}</p>
      <div className="mt-1.5 flex items-center gap-3">
        {avatar}
        <div className="min-w-0">
          <p className="font-headline text-[17px] leading-6 text-[#28252B]">{name}</p>
          <p className="font-body text-[14px] leading-5 text-[#7F7A82] tabular-nums">{sub}</p>
        </div>
      </div>
    </div>
  );
}

export function SuccessScreen({ record, senderName, onHome, onTransferMore, onReplay }: SuccessScreenProps) {
  const { intent } = record;
  const isTransfer = intent.action === 'transfer';
  const isBill = intent.action === 'electric_bill' || intent.action === 'water_bill';
  const amount = formatCurrencyVND(intent.amount).replace(/đ$/, '');
  const recipientSub = isBill
    ? `Mã KH: ${intent.recipientPhoneOrCode.replace(/^Mã KH:\s*/, '')}`
    : `${intent.action === 'topup' ? 'Nạp tiền điện thoại' : 'Ví MoMo'} - ${intent.recipientPhoneOrCode}`;

  return (
    <div className="min-h-screen w-full bg-light-surface-container flex items-center justify-center p-0 sm:p-4">
      <div className="page-in relative w-full max-w-[412px] sm:max-w-[436px] h-[100dvh] sm:h-[916px] sm:max-h-[calc(100dvh-2rem)] bg-[#F3F3F7] device-frame flex flex-col overflow-hidden">
        <DeviceStatusBar />
        <main className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:none] pb-6">
          {/* Kết quả */}
          <section className="rounded-b-[28px] px-4 pt-5 sm:pt-12 pb-5" style={PINK_WAVE} aria-live="polite">
            <div className="flex items-start justify-between">
              <span className="w-14 h-14 rounded-full border-[4px] border-[#7BC74D] inline-flex items-center justify-center text-[#7BC74D]">
                <Icon name="check" className="text-[34px]" />
              </span>
              <span className="h-10 px-3 rounded-full bg-white border border-[#E9DFE5] inline-flex items-center gap-2 text-[#28252B]">
                <Icon name="support_agent" className="text-[22px]" />
                <span className="h-5 w-px bg-[#DDD]" />
                <button type="button" onClick={onHome} aria-label="Về trang chủ" className="inline-flex">
                  <Icon name="home" className="text-[22px]" />
                </button>
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <h1 className="font-headline text-[22px] text-[#3A3640]">Giao dịch thành công</h1>
              <span className="h-10 px-3 rounded-full bg-white inline-flex items-center gap-1.5 font-title text-[14px] text-[#28252B]">
                Chia sẻ <Icon name="share" className="text-[20px]" />
              </span>
            </div>

            <p className="mt-2 font-display text-[52px] leading-[60px] tabular-nums" style={{ color: PINK }}>
              {amount}
              <span className="ml-1 text-[28px] text-[#B9B4BC]">đ</span>
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="h-9 px-3 rounded-full bg-white/80 inline-flex items-center gap-1.5 font-body text-[14px] text-[#3C3840]">
                <Icon name="bar_chart" className="text-[18px] text-[#9DA1A4]" />
                Không tính vào chi tiêu
                <Icon name="expand_more" className="text-[18px]" />
              </span>
              <button
                type="button"
                onClick={onReplay}
                aria-label="Nghe lại kết quả giao dịch"
                className="h-9 px-3 rounded-full inline-flex items-center gap-1.5 font-title text-[14px] text-white"
                style={{ backgroundColor: PINK }}
              >
                <Icon name="volume_up" className="text-[18px]" />
                Nghe lại
              </button>
            </div>

            <p className="mt-3 font-body text-[14px] text-[#7F7A82]">
              {record.completedAt.replace(' • ', ' - ')} - Mã giao dịch:{' '}
              <span className="font-title" style={{ color: PINK }}>
                #{record.id}
              </span>
            </p>

            {/* Thẻ chi tiết */}
            <div className="mt-4 rounded-[22px] bg-white border border-[#EFEAEE] p-4 flex flex-col gap-4">
              <Party
                label="Từ"
                name={senderName}
                sub={intent.note ? `“${intent.note}”` : 'Ví MoMo'}
                avatar={
                  <span className="w-12 h-12 shrink-0 rounded-full bg-[#A50064] text-white font-display text-[13px] leading-[12px] inline-flex items-center justify-center text-center">
                    mo
                    <br />
                    mo
                  </span>
                }
              />
              <Party
                label="Tới"
                name={intent.recipientName}
                sub={recipientSub}
                avatar={
                  <span className="w-12 h-12 shrink-0 rounded-full border border-[#ECE9ED] inline-flex items-center justify-center text-[#28252B]">
                    <Icon
                      name={isBill ? 'receipt_long' : intent.action === 'topup' ? 'smartphone' : 'person'}
                      className="text-[26px]"
                    />
                  </span>
                }
              />

              <div className="flex items-center justify-between rounded-xl bg-[#F6F6F9] px-3 py-2.5">
                <span className="font-body text-[14px] text-[#6B666D]">Số dư Ví MoMo còn</span>
                <span className="font-headline text-[17px] text-[#28252B] tabular-nums">
                  {formatCurrencyVND(record.newBalance)}
                </span>
              </div>

              <div className="rounded-xl border-2 border-dashed border-[#F3C6DD] px-3 py-3 flex items-center gap-3">
                <p className="flex-1 font-body text-[15px] leading-5 text-[#3C3840]">
                  Lưu mẫu giao dịch để chuyển lại nhanh hơn
                </p>
                <span className="h-10 px-3 rounded-xl bg-[#FDEAF3] inline-flex items-center gap-1 font-title text-[14px]" style={{ color: PINK }}>
                  <Icon name="note_add" className="text-[20px]" />
                  Lưu mẫu
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {isTransfer ? (
                <>
                  <button
                    type="button"
                    onClick={onTransferMore}
                    className="h-14 rounded-2xl bg-[#FDE3F0] font-headline text-[17px]"
                    style={{ color: PINK }}
                  >
                    Chuyển thêm
                  </button>
                  <span className="h-14 rounded-2xl bg-[#FDE3F0] inline-flex items-center justify-center font-headline text-[17px]" style={{ color: PINK }}>
                    Chia tiền
                  </span>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onHome}
                  className="col-span-2 h-14 rounded-2xl bg-[#FDE3F0] font-headline text-[17px]"
                  style={{ color: PINK }}
                >
                  Về trang chủ
                </button>
              )}
            </div>
          </section>

          {/* Khảo sát (minh họa) */}
          <section className="mx-4 mt-4 rounded-[22px] bg-white border border-[#F6D3E4] overflow-hidden">
            <p className="bg-[#FFF4F9] px-4 py-3 text-center font-title text-[16px] text-[#28252B]">
              Bạn thấy giao diện <span style={{ color: PINK }}>Kết quả giao dịch</span> mới thế nào?
            </p>
            <div className="grid grid-cols-3 py-4">
              {[
                ['sentiment_dissatisfied', 'Hạn chế'],
                ['sentiment_neutral', 'Ổn'],
                ['sentiment_very_satisfied', 'Hài lòng'],
              ].map(([icon, label]) => (
                <div key={label} className="flex flex-col items-center gap-1 text-[#9DA1A4]">
                  <Icon name={icon} className="text-[44px]" />
                  <span className="font-body text-[14px]">{label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="mx-4 mt-3 h-14 rounded-[18px] bg-white px-4 flex items-center gap-3">
            <Icon name="account_balance_wallet" className="text-[26px] text-[#21B8AE]" />
            <span className="flex-1 font-title text-[16px] text-[#28252B]">Chi tiêu tháng này</span>
            <Icon name="chevron_right" className="text-[22px]" style={{ color: PINK }} />
          </section>
        </main>
      </div>
    </div>
  );
}