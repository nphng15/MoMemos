import { Icon } from './HomeScreen';

const DIGITS: { key: string; sub?: string }[] = [
  { key: '1' },
  { key: '2', sub: 'ABC' },
  { key: '3', sub: 'DEF' },
  { key: '4', sub: 'GHI' },
  { key: '5', sub: 'JKL' },
  { key: '6', sub: 'MNO' },
  { key: '7', sub: 'PQRS' },
  { key: '8', sub: 'TUV' },
  { key: '9', sub: 'WXYZ' },
];

interface NumberPadProps {
  onKey: (key: string) => void;
  /** Phím góc trái dưới (ví dụ "000"); bỏ trống thì để ô trống như bàn phím PIN. */
  leftKey?: string;
}

/** Bàn phím số kiểu iOS dùng cho nhập tiền và nhập PIN. */
export function NumberPad({ onKey, leftKey }: NumberPadProps) {
  const keyClass =
    'h-[50px] rounded-lg bg-white shadow-[0_1px_0_rgba(0,0,0,0.3)] inline-flex flex-col items-center justify-center text-[#111] active:bg-[#E5E6EA]';
  const digit = (key: string, sub?: string) => (
    <button key={key} type="button" onClick={() => onKey(key)} aria-label={`Phím ${key}`} className={keyClass}>
      <span className="font-body text-[24px] leading-6">{key}</span>
      {sub && <span className="font-title text-[9px] tracking-[2px]">{sub}</span>}
    </button>
  );
  return (
    <div className="bg-[#D5D7DD] px-1.5 pt-1.5 pb-2 grid grid-cols-3 gap-1.5">
      {DIGITS.map(({ key, sub }) => digit(key, sub))}
      {leftKey ? digit(leftKey) : <span aria-hidden="true" />}
      {digit('0')}
      <button
        type="button"
        onClick={() => onKey('back')}
        aria-label="Xóa"
        className="h-[50px] rounded-lg inline-flex items-center justify-center text-[#111] active:bg-[#C4C6CD]"
      >
        <Icon name="backspace" className="text-[26px]" />
      </button>
    </div>
  );
}
