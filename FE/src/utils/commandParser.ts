import { MOCK_BILLS, MOCK_CONTACTS, USER_PROFILE } from '../data/mockData';
import type { Contact, ParsedIntent } from '../types/assistant';
import { normalizeVietnamese } from './formatters';

export interface ParseResult {
  ok: true;
  intent: ParsedIntent;
}

export interface ParseFailure {
  ok: false;
  reason: 'empty' | 'unknown_intent' | 'missing_amount' | 'missing_recipient';
  message: string;
  rawCommand: string;
  partialRecipient?: Contact;
  partialAmount?: number;
}

export type CommandParseOutcome = ParseResult | ParseFailure;

const NUMBER_WORDS: Record<string, number> = {
  mot: 1,
  hai: 2,
  ba: 3,
  bon: 4,
  tu: 4,
  nam: 5,
  lam: 5,
  sau: 6,
  bay: 7,
  tam: 8,
  chin: 9,
  muoi: 10,
  chuc: 10,
  tram: 100,
};

function parseSpokenVietnameseNumber(normalized: string): number | null {
  const spokenMatch = normalized.match(
    /\b(mot|hai|ba|bon|tu|nam|sau|bay|tam|chin|muoi)\s*(tram)?\s*(ngan|nghin|k|trieu|cu|chuc)?\b/
  );
  if (!spokenMatch) return null;

  const base = NUMBER_WORDS[spokenMatch[1]];
  if (!base) return null;

  const hasHundred = Boolean(spokenMatch[2]);
  const unit = spokenMatch[3];

  if (!hasHundred && !unit) return null;

  let value = base;
  if (hasHundred) {
    value *= 100;
  }

  if (unit === 'chuc') {
    value *= 10_000;
  } else if (unit === 'ngan' || unit === 'nghin' || unit === 'k') {
    value *= 1_000;
  } else if (unit === 'trieu' || unit === 'cu') {
    value *= 1_000_000;
  } else if (hasHundred) {
    value *= 1_000;
  }

  return value >= 1_000 ? value : null;
}

export function extractAmountVND(rawInput: string): number | null {
  const normalized = normalizeVietnamese(rawInput);

  // Match "1 trieu 5", "1,5 trieu", "2 cu", "500k", "500 ngan", "500 nghin", "500.000", "500000"
  const millionHalfMatch = normalized.match(/(\d+)\s*(trieu|cu)\s*(\d)\b/);
  if (millionHalfMatch) {
    const whole = Number(millionHalfMatch[1]);
    const frac = Number(millionHalfMatch[3]);
    return whole * 1_000_000 + frac * 100_000;
  }

  const decimalUnitMatch = normalized.match(
    /(\d+(?:[.,]\d+)?)\s*(trieu|tr|cu|ngan|nghin|k|dong|d|vnd)?\b/
  );

  if (decimalUnitMatch) {
    const rawNum = decimalUnitMatch[1];
    const unit = decimalUnitMatch[2] ?? '';

    if (unit === 'trieu' || unit === 'tr' || unit === 'cu') {
      const parsed = Number(rawNum.replace(',', '.'));
      if (!Number.isNaN(parsed) && parsed > 0) {
        return Math.round(parsed * 1_000_000);
      }
    }

    if (unit === 'ngan' || unit === 'nghin' || unit === 'k') {
      const parsed = Number(rawNum.replace(',', '.'));
      if (!Number.isNaN(parsed) && parsed > 0) {
        return Math.round(parsed * 1_000);
      }
    }

    const digitsOnly = Number(rawNum.replace(/[.,]/g, ''));
    if (!Number.isNaN(digitsOnly)) {
      if (digitsOnly >= 1_000) {
        return digitsOnly;
      }
      if (digitsOnly >= 10 && digitsOnly < 1_000 && (unit === 'd' || unit === 'dong' || !unit)) {
        // Common shorthand in Vietnamese e.g. "chuyen Kien 500"
        return digitsOnly * 1_000;
      }
    }
  }

  return parseSpokenVietnameseNumber(normalized);
}

export function findContactInCommand(rawInput: string): Contact | undefined {
  const normalized = ` ${normalizeVietnamese(rawInput)} `;
  let bestContact: Contact | undefined;
  let bestLength = 0;

  for (const contact of MOCK_CONTACTS) {
    const candidates = [contact.name, contact.relationship, ...contact.aliases];
    for (const alias of candidates) {
      const cleanAlias = normalizeVietnamese(alias);
      if (!cleanAlias) continue;
      if (normalized.includes(` ${cleanAlias} `) && cleanAlias.length > bestLength) {
        bestContact = contact;
        bestLength = cleanAlias.length;
      }
    }
  }

  return bestContact;
}

export function isVoiceConfirmCommand(rawInput: string): boolean {
  const normalized = normalizeVietnamese(rawInput);
  return [
    'dung roi',
    'dung',
    'xac nhan',
    'dong y',
    'ok',
    'chuyen di',
    'chuyen luon',
    'duoc roi',
    'uk',
  ].some((phrase) => normalized === phrase || normalized.includes(phrase));
}

export function isVoiceCancelCommand(rawInput: string): boolean {
  const normalized = normalizeVietnamese(rawInput);
  return ['huy', 'khong', 'sua lai', 'quay lai', 'thoi', 'bo qua'].some(
    (phrase) => normalized === phrase || normalized.includes(phrase)
  );
}

export function parseUserCommand(rawInput: string): CommandParseOutcome {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      reason: 'empty',
      message: 'Bác hãy bấm nút Micro để nói hoặc gõ yêu cầu vào ô bên dưới nhé.',
      rawCommand: rawInput,
    };
  }

  const normalized = normalizeVietnamese(trimmed);
  const extractedAmount = extractAmountVND(trimmed);
  const matchedContact = findContactInCommand(trimmed);

  // 1. Electric bill
  if (
    normalized.includes('tien dien') ||
    normalized.includes('hoa don dien') ||
    normalized.includes('dong dien') ||
    normalized.includes('evn')
  ) {
    const bill = MOCK_BILLS.find((item) => item.type === 'electric_bill')!;
    return {
      ok: true,
      intent: {
        action: 'electric_bill',
        actionLabel: 'Thanh toán hóa đơn điện',
        recipientName: bill.provider,
        recipientSubLabel: `Hóa đơn ${bill.period} • ${bill.address}`,
        recipientPhoneOrCode: `Mã KH: ${bill.customerCode}`,
        amount: extractedAmount ?? bill.amount,
        note: `Thanh toán hóa đơn điện ${bill.period}`,
        rawCommand: trimmed,
        confidence: 'high',
      },
    };
  }

  // 2. Water bill
  if (
    normalized.includes('tien nuoc') ||
    normalized.includes('hoa don nuoc') ||
    normalized.includes('dong nuoc')
  ) {
    const bill = MOCK_BILLS.find((item) => item.type === 'water_bill')!;
    return {
      ok: true,
      intent: {
        action: 'water_bill',
        actionLabel: 'Thanh toán hóa đơn nước',
        recipientName: bill.provider,
        recipientSubLabel: `Hóa đơn ${bill.period} • ${bill.address}`,
        recipientPhoneOrCode: `Mã KH: ${bill.customerCode}`,
        amount: extractedAmount ?? bill.amount,
        note: `Thanh toán hóa đơn nước ${bill.period}`,
        rawCommand: trimmed,
        confidence: 'high',
      },
    };
  }

  // 3. Phone top-up
  if (
    normalized.includes('nap dien thoai') ||
    normalized.includes('nap card') ||
    normalized.includes('nap the') ||
    normalized.includes('mua the') ||
    normalized.includes('dien thoai')
  ) {
    const amount = extractedAmount ?? 100_000;
    return {
      ok: true,
      intent: {
        action: 'topup',
        actionLabel: 'Nạp tiền điện thoại',
        recipientName: `Số của bác (${USER_PROFILE.carrier})`,
        recipientSubLabel: USER_PROFILE.displayName,
        recipientPhoneOrCode: USER_PROFILE.phone,
        amount,
        note: 'Nạp trực tiếp vào thuê bao',
        rawCommand: trimmed,
        confidence: 'high',
      },
    };
  }

  // 4. Money transfer
  const looksLikeTransfer =
    normalized.includes('chuyen') ||
    normalized.includes('gui') ||
    normalized.includes('cho') ||
    Boolean(matchedContact);

  if (looksLikeTransfer) {
    if (!matchedContact) {
      return {
        ok: false,
        reason: 'missing_recipient',
        message: 'Bác muốn chuyển tiền cho ai ạ? Bác chọn nhanh người thân bên dưới nhé.',
        rawCommand: trimmed,
        partialAmount: extractedAmount ?? undefined,
      };
    }

    if (!extractedAmount) {
      return {
        ok: false,
        reason: 'missing_amount',
        message: `Bác muốn chuyển cho ${matchedContact.name} bao nhiêu tiền ạ?`,
        rawCommand: trimmed,
        partialRecipient: matchedContact,
      };
    }

    return {
      ok: true,
      intent: {
        action: 'transfer',
        actionLabel: 'Chuyển tiền qua danh bạ',
        recipientName: matchedContact.name,
        recipientSubLabel: matchedContact.relationship,
        recipientPhoneOrCode: matchedContact.phone,
        amount: extractedAmount,
        note: `Chuyển tiền cho ${matchedContact.relationship.toLowerCase()}`,
        rawCommand: trimmed,
        confidence: 'high',
      },
    };
  }

  return {
    ok: false,
    reason: 'unknown_intent',
    message:
      'Bác thử nói hoặc gõ ngắn gọn như: "Chuyển cho con trai Kiên 500 ngàn", "Đóng tiền điện" hoặc "Nạp điện thoại 100 ngàn".',
    rawCommand: trimmed,
  };
}
