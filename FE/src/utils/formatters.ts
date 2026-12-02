export function formatCurrencyVND(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)}đ`;
}

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

function readThreeDigits(num: number, showZeroHundred: boolean): string {
  const hundreds = Math.floor(num / 100);
  const tens = Math.floor((num % 100) / 10);
  const ones = num % 10;

  const parts: string[] = [];

  if (hundreds > 0 || showZeroHundred) {
    parts.push(`${DIGITS[hundreds]} trăm`);
  }

  if (tens === 0) {
    if (ones > 0) {
      if (hundreds > 0 || showZeroHundred) {
        parts.push('lẻ');
      }
      parts.push(DIGITS[ones]);
    }
  } else if (tens === 1) {
    parts.push('mười');
    if (ones === 5) {
      parts.push('lăm');
    } else if (ones > 0) {
      parts.push(DIGITS[ones]);
    }
  } else {
    parts.push(`${DIGITS[tens]} mươi`);
    if (ones === 1) {
      parts.push('mốt');
    } else if (ones === 5) {
      parts.push('lăm');
    } else if (ones > 0) {
      parts.push(DIGITS[ones]);
    }
  }

  return parts.join(' ');
}

export function numberToVietnameseWords(amount: number): string {
  if (amount <= 0) return 'không đồng';

  const units = ['', 'nghìn', 'triệu', 'tỷ'];
  const groups: number[] = [];
  let remaining = Math.floor(amount);

  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    const groupValue = groups[i];
    if (groupValue === 0) continue;

    const showZeroHundred = i < groups.length - 1;
    const text = readThreeDigits(groupValue, showZeroHundred);
    const unit = units[i] ?? '';
    parts.push(unit ? `${text} ${unit}` : text);
  }

  const joined = parts.join(' ').trim();
  const capitalized = joined.charAt(0).toUpperCase() + joined.slice(1);
  return `${capitalized} đồng`;
}

export function normalizeVietnamese(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
