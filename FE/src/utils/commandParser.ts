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

// --- Voice confirm / cancel -------------------------------------------------
// Danh sách từ phải khớp BE/app/nlu_rules.py; BE/tests/fixtures/confirm_cases.json
// được cả vitest và pytest kiểm tra.
// An toàn là trên hết: không bao giờ được coi một câu từ chối là xác nhận.
// normalizeVietnamese() bỏ dấu nên "đúng" / "đừng" / "dừng" đều thành "dung";
// vì vậy so khớp trên chữ CÓ DẤU (NFC, chữ thường) theo ranh giới từ. Dạng bỏ
// dấu chỉ dùng cho những cụm không mơ hồ.

function toVoiceTokens(rawInput: string): string[] {
  return rawInput
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

function toAsciiTokens(rawInput: string): string[] {
  return normalizeVietnamese(rawInput)
    .replace(/[.,]/g, ' ')
    .split(' ')
    .filter(Boolean);
}

function containsPhrase(tokens: string[], phrase: string): boolean {
  const padded = ` ${tokens.join(' ')} `;
  return padded.includes(` ${phrase} `);
}

const CANCEL_PHRASES_ACCENTED = [
  'huỷ',
  'hủy',
  'không',
  'chưa',
  'sai',
  'đừng',
  'dừng',
  'khoan',
  'chờ',
  'đợi',
  'thôi',
  'sửa lại',
  'quay lại',
  'bỏ qua',
  'làm lại',
  'không phải',
  'không đúng',
  'chưa đúng',
  'xem lại',
  // Hoãn: "ừ để mai", "vâng để sau" không phải "chuyển ngay".
  'để sau',
  'để mai',
  'mai',
  'tí nữa',
  'lát nữa',
  'chút nữa',
  'từ từ',
  'nghĩ đã',
  'nhầm',
  // Sửa: "ok nhưng đổi thành 200k" không xác nhận thẻ cũ.
  'nhưng',
  'đổi',
];

// Bỏ dấu nhưng vẫn không mơ hồ (không trùng với từ xác nhận nào).
const CANCEL_PHRASES_ASCII = [
  'huy',
  'khong',
  'chua',
  'sai',
  'khoan',
  'thoi',
  'sua lai',
  'quay lai',
  'bo qua',
  'lam lai',
  'dung lai',
  'cho da',
  'doi da',
  'cho chut',
  'doi chut',
  'xem lai',
  'de sau',
  'de mai',
  'mai',
  'ti nua',
  'lat nua',
  'chut nua',
  'tu tu',
  'nghi da',
  'nham',
  'nhung',
  'doi',
];

const CONFIRM_PHRASES_ACCENTED = [
  'đúng rồi',
  'đúng',
  'xác nhận',
  'đồng ý',
  'ok',
  'oke',
  'okay',
  'chuyển đi',
  'chuyển luôn',
  'được rồi',
  'được',
  'ừ',
  'ừm',
  'uk',
  'vâng',
];

// Không có "dung"/"dung roi": bỏ dấu thì không phân biệt được với "dừng".
const CONFIRM_PHRASES_ASCII = [
  'xac nhan',
  'dong y',
  'ok',
  'oke',
  'okay',
  'chuyen di',
  'chuyen luon',
  'duoc roi',
  'uk',
  'vang',
];

// Từ đệm được phép đứng cạnh câu xác nhận ("Đúng rồi con ạ", "Ok chuyển luôn đi").
const CONFIRM_FILLERS_ACCENTED = new Set([
  'rồi', 'ạ', 'à', 'nhé', 'nha', 'nhá', 'đi', 'luôn', 'vậy', 'thế', 'đó', 'ấy',
  'con', 'cháu', 'bác', 'em', 'anh', 'chị', 'mình', 'tôi', 'là', 'dạ', 'giúp',
  'hộ', 'cho', 'momo',
]);
const CONFIRM_FILLERS_ASCII = new Set([
  'roi', 'a', 'nhe', 'nha', 'di', 'luon', 'vay', 'the', 'do', 'ay', 'con', 'chau',
  'bac', 'em', 'anh', 'chi', 'minh', 'toi', 'la', 'da', 'giup', 'ho', 'cho', 'momo',
]);

/**
 * Câu chỉ gồm cụm xác nhận + từ đệm. "Đúng là Kiên nhưng 300 ngàn" KHÔNG phải
 * xác nhận vì còn nội dung khác.
 */
function isOnlyConfirmation(
  tokens: string[],
  phrases: string[],
  fillers: Set<string>
): boolean {
  const sorted = [...phrases].sort((a, b) => b.split(' ').length - a.split(' ').length);
  let i = 0;
  let matchedAny = false;
  while (i < tokens.length) {
    const phrase = sorted.find((p) => {
      const parts = p.split(' ');
      return parts.every((part, k) => tokens[i + k] === part);
    });
    if (phrase) {
      matchedAny = true;
      i += phrase.split(' ').length;
      continue;
    }
    if (!fillers.has(tokens[i])) return false;
    i += 1;
  }
  return matchedAny;
}

export function isVoiceCancelCommand(rawInput: string): boolean {
  const accented = toVoiceTokens(rawInput);
  if (CANCEL_PHRASES_ACCENTED.some((p) => containsPhrase(accented, p))) return true;
  const ascii = toAsciiTokens(rawInput);
  return CANCEL_PHRASES_ASCII.some((p) => containsPhrase(ascii, p));
}

export function isVoiceConfirmCommand(rawInput: string): boolean {
  if (isVoiceCancelCommand(rawInput)) return false;
  return (
    isOnlyConfirmation(toVoiceTokens(rawInput), CONFIRM_PHRASES_ACCENTED, CONFIRM_FILLERS_ACCENTED) ||
    isOnlyConfirmation(toAsciiTokens(rawInput), CONFIRM_PHRASES_ASCII, CONFIRM_FILLERS_ASCII)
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
