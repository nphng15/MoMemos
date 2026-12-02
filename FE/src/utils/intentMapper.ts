import type { IntentResult, PendingSlots } from '../api/assistantApi';
import { MOCK_BILLS, MOCK_CONTACTS, USER_PROFILE } from '../data/mockData';
import type { ParsedIntent } from '../types/assistant';
import type { CommandParseOutcome } from './commandParser';
import { isVoiceCancelCommand, isVoiceConfirmCommand } from './commandParser';

export type MappedIntentOutcome = CommandParseOutcome | { ok: 'confirm' } | { ok: 'cancel' };

const DEFAULT_TOPUP_AMOUNT = 100_000;

export const CONFIRM_STAGE_HINT = 'Bác nói "Đúng rồi" để chuyển, hoặc "Hủy" để làm lại ạ.';

const UNKNOWN_MESSAGE =
  'Bác thử nói hoặc gõ ngắn gọn như: "Chuyển cho con trai Kiên 500 ngàn", "Đóng tiền điện" hoặc "Nạp điện thoại 100 ngàn".';

function positiveAmount(amount: number | null): number | null {
  return typeof amount === 'number' && Number.isFinite(amount) && amount > 0 ? amount : null;
}

/**
 * Chuyển kết quả /api/intent sang cùng dạng với parseUserCommand() để App xử lý
 * một kiểu duy nhất. Nhãn/ghi chú giữ y hệt parseUserCommand.
 */
export function mapIntentResult(res: IntentResult, rawText: string): MappedIntentOutcome {
  const trimmed = rawText.trim();
  const amount = positiveAmount(res.amount);

  switch (res.intent) {
    case 'confirm':
      // Lớp an toàn thứ hai: không tin BE mù quáng.
      // - Có từ từ chối → huỷ.
      // - Chỉ xác nhận khi câu CHỈ gồm cụm xác nhận + từ đệm. "Đúng là Kiên nhưng
      //   300 ngàn" hay "ừ chuyển cho Kiên 300 ngàn" không được chạy thẻ cũ (500k).
      if (isVoiceCancelCommand(rawText)) return { ok: 'cancel' };
      if (isVoiceConfirmCommand(rawText)) return { ok: 'confirm' };
      return {
        ok: false,
        reason: 'unknown_intent',
        message: CONFIRM_STAGE_HINT,
        rawCommand: trimmed,
      };

    case 'cancel':
      return { ok: 'cancel' };

    case 'electric_bill':
    case 'water_bill': {
      const bill = MOCK_BILLS.find((item) => item.type === res.intent)!;
      const isElectric = res.intent === 'electric_bill';
      return {
        ok: true,
        intent: {
          action: res.intent,
          actionLabel: isElectric ? 'Thanh toán hóa đơn điện' : 'Thanh toán hóa đơn nước',
          recipientName: bill.provider,
          recipientSubLabel: `Hóa đơn ${bill.period} • ${bill.address}`,
          recipientPhoneOrCode: `Mã KH: ${bill.customerCode}`,
          amount: amount ?? bill.amount,
          note: `${isElectric ? 'Thanh toán hóa đơn điện' : 'Thanh toán hóa đơn nước'} ${bill.period}`,
          rawCommand: trimmed,
          confidence: 'high',
        },
      };
    }

    case 'topup':
      return {
        ok: true,
        intent: {
          action: 'topup',
          actionLabel: 'Nạp tiền điện thoại',
          recipientName: `Số của bác (${USER_PROFILE.carrier})`,
          recipientSubLabel: USER_PROFILE.displayName,
          recipientPhoneOrCode: USER_PROFILE.phone,
          amount: amount ?? DEFAULT_TOPUP_AMOUNT,
          note: 'Nạp trực tiếp vào thuê bao',
          rawCommand: trimmed,
          confidence: 'high',
        },
      };

    case 'transfer': {
      const contact = res.recipient_id
        ? MOCK_CONTACTS.find((item) => item.id === res.recipient_id)
        : undefined;

      if (!contact || res.missing.includes('recipient')) {
        return {
          ok: false,
          reason: 'missing_recipient',
          message:
            res.reply || 'Bác muốn chuyển tiền cho ai ạ? Bác chọn nhanh người thân bên dưới nhé.',
          rawCommand: trimmed,
          partialAmount: amount ?? undefined,
        };
      }

      if (amount === null || res.missing.includes('amount')) {
        return {
          ok: false,
          reason: 'missing_amount',
          message: res.reply || `Bác muốn chuyển cho ${contact.name} bao nhiêu tiền ạ?`,
          rawCommand: trimmed,
          partialRecipient: contact,
        };
      }

      return {
        ok: true,
        intent: {
          action: 'transfer',
          actionLabel: 'Chuyển tiền qua danh bạ',
          recipientName: contact.name,
          recipientSubLabel: contact.relationship,
          recipientPhoneOrCode: contact.phone,
          amount,
          note: `Chuyển tiền cho ${contact.relationship.toLowerCase()}`,
          rawCommand: trimmed,
          confidence: 'high',
        },
      };
    }

    default:
      return {
        ok: false,
        reason: 'unknown_intent',
        message: res.reply || UNKNOWN_MESSAGE,
        rawCommand: trimmed,
      };
  }
}

/**
 * Thông tin của thẻ chuyển tiền đang chờ xác nhận, gửi kèm khi người dùng nói
 * ở màn xác nhận: "đổi thành 200k" → thẻ MỚI cho cùng người nhận (vẫn phải xác nhận lại).
 */
export function pendingFromIntent(intent: ParsedIntent): PendingSlots | null {
  if (intent.action !== 'transfer') return null;
  const contact = MOCK_CONTACTS.find((item) => item.name === intent.recipientName);
  return contact ? { recipient_id: contact.id, amount: intent.amount } : null;
}
