import { useState } from 'react';
import { Icon } from './HomeScreen';
import { NumberPad } from './NumberPad';

const PIN_LENGTH = 6;
/** PIN demo của bản mẫu. */
const DEMO_PIN = '000000';

export function isValidPin(pin: string): boolean {
  return pin === DEMO_PIN;
}

export function nextPin(pin: string, key: string): string {
  if (key === 'back') return pin.slice(0, -1);
  return pin.length >= PIN_LENGTH ? pin : pin + key;
}

interface PinSheetProps {
  /** Gọi khi đủ 6 số; trả về false nếu PIN sai. */
  onSubmit: (pin: string) => boolean;
  onClose: () => void;
}

/** Bảng "Nhập mã PIN xác thực" trượt từ dưới lên, phủ lên màn Thanh toán an toàn. */
export function PinSheet({ onSubmit, onClose }: PinSheetProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const press = (key: string) => {
    if (key !== 'back') setError(false);
    const next = nextPin(pin, key);
    setPin(next);
    if (next.length === PIN_LENGTH && key !== 'back') {
      if (!onSubmit(next)) {
        setError(true);
        setPin('');
      }
    }
  };

  return (
    <>
      <div className="absolute inset-0 z-40 bg-black/45" aria-hidden="true" onClick={onClose} />
      <div
        role="dialog"
        aria-label="Nhập mã PIN xác thực"
        className="sheet-up absolute inset-x-0 bottom-0 z-50 rounded-t-[24px] bg-white overflow-hidden"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-[#DAD7DD]" />
        <div className="relative h-14 flex items-center justify-center border-b border-[#EEECEF]">
          <h2 className="font-headline text-[18px] text-[#28252B]">Nhập mã PIN xác thực</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="absolute right-3 w-10 h-10 inline-flex items-center justify-center text-[#28252B]"
          >
            <Icon name="close" className="text-[26px]" />
          </button>
        </div>

        <div className="px-6 pt-5 pb-4 flex flex-col items-center">
          <div
            className={`w-[280px] h-[68px] rounded-full border bg-[#F6F6F8] flex items-center justify-center gap-4 ${
              error ? 'border-[#E5484D] pin-shake' : 'border-[#E3E1E6]'
            }`}
            aria-live="polite"
            aria-label={`Đã nhập ${pin.length} trên 6 số`}
          >
            {Array.from({ length: PIN_LENGTH }, (_, i) => (
              <span
                key={i}
                data-pin-dot
                className={`w-4 h-4 rounded-full transition-colors ${i < pin.length ? 'bg-[#28252B]' : 'bg-[#D9D7DC]'}`}
              />
            ))}
          </div>
          <p className="mt-2 h-5 font-body text-[14px] text-[#E5484D]" role={error ? 'alert' : undefined}>
            {error ? 'Mã PIN không đúng. Vui lòng nhập lại.' : ''}
          </p>
          <p className="mt-2 font-body text-[16px] text-[#1681CE]">Quên mã PIN?</p>
        </div>

        <NumberPad onKey={press} />
      </div>
    </>
  );
}
