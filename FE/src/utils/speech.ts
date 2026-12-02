import type { ActionType, ParsedIntent } from '../types/assistant';
import { numberToVietnameseWords } from './formatters';

/** numberToVietnameseWords viết hoa chữ đầu; giữa câu thì viết thường. */
function amountInWords(amount: number): string {
  const spelled = numberToVietnameseWords(amount);
  return spelled.charAt(0).toLowerCase() + spelled.slice(1);
}

const ACTION_VERB: Record<ActionType, string> = {
  transfer: 'chuyển',
  electric_bill: 'đóng tiền điện',
  water_bill: 'đóng tiền nước',
  topup: 'nạp tiền điện thoại',
};

/** Câu đọc khi số tiền lớn hơn số dư: người khiếm thị không thấy được thông báo đỏ trên thẻ. */
export function buildInsufficientBalanceSpeech(intent: ParsedIntent): string {
  const words = amountInWords(intent.amount);
  return `Số dư của bác không đủ để ${ACTION_VERB[intent.action]} ${words}. Bác nói Hủy để làm lại nhé.`;
}

/** Câu đọc lại thẻ xác nhận. Thiếu số dư thì nói rõ, không mời nói "Đúng rồi". */
export function buildConfirmationSpeech(intent: ParsedIntent, balance: number): string {
  if (intent.amount > balance) return buildInsufficientBalanceSpeech(intent);
  const words = amountInWords(intent.amount);
  return `${intent.actionLabel} cho ${intent.recipientName}, số tiền ${words}. Bác nói Đúng rồi hoặc bấm nút màu xanh để chuyển ngay.`;
}
