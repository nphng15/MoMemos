import type { Contact, ParsedIntent, QuickSuggestion, UtilityBill } from '../types/assistant';

export const INITIAL_BALANCE = 2_450_000;

export const USER_PROFILE = {
  displayName: 'Bác Nguyễn Văn Hùng',
  greeting: 'Chào buổi sáng!',
  phone: '0912 ••• 889',
  carrier: 'Viettel',
};

export const MOCK_CONTACTS: Contact[] = [
  {
    id: 'contact-kien',
    name: 'Con trai Kiên',
    relationship: 'Con trai',
    aliases: ['kien', 'con trai kien', 'con trai', 'anh kien', 'be kien'],
    phone: '0908 ••• 412',
    avatarEmoji: '👨',
  },
  {
    id: 'contact-ut',
    name: 'Thằng Út (Minh Quân)',
    relationship: 'Thằng Út',
    aliases: ['ut', 'thang ut', 'quan', 'em ut', 'con ut'],
    phone: '0987 ••• 321',
    avatarEmoji: '🧑',
  },
  {
    id: 'contact-lan',
    name: 'Bà xã Lan',
    relationship: 'Bà xã',
    aliases: ['lan', 'ba xa', 'vo', 'co lan', 'me kien'],
    phone: '0909 ••• 233',
    avatarEmoji: '👩',
  },
  {
    id: 'contact-vy',
    name: 'Cháu gái Thảo Vy',
    relationship: 'Cháu gái',
    aliases: ['vy', 'chau vy', 'be vy', 'chau gai'],
    phone: '0938 ••• 566',
    avatarEmoji: '👧',
  },
];

export const MOCK_BILLS: UtilityBill[] = [
  {
    id: 'bill-electric',
    type: 'electric_bill',
    provider: 'Điện lực EVN — Nhà mình',
    customerCode: 'PE0400018294',
    period: 'Tháng 12/2026',
    amount: 685_000,
    address: '124 Nguyễn Đình Chiểu, Q.3',
  },
  {
    id: 'bill-water',
    type: 'water_bill',
    provider: 'Cấp nước SAWACO — Nhà mình',
    customerCode: 'WA0400219582',
    period: 'Tháng 12/2026',
    amount: 142_000,
    address: '124 Nguyễn Đình Chiểu, Q.3',
  },
];

export const QUICK_SUGGESTIONS: QuickSuggestion[] = [
  {
    id: 'sug-transfer',
    title: 'Chuyển tiền cho con',
    subtitle: 'Con trai Kiên • 500.000đ',
    command: 'Chuyển cho con trai Kiên 500 ngàn',
    icon: 'transfer',
  },
  {
    id: 'sug-electric',
    title: 'Đóng tiền điện',
    subtitle: 'Hóa đơn tháng này • 685.000đ',
    command: 'Đóng tiền điện tháng này giúp bác',
    icon: 'electric',
  },
  {
    id: 'sug-topup',
    title: 'Nạp điện thoại',
    subtitle: 'Số của bác • 100.000đ',
    command: 'Nạp điện thoại 100 ngàn',
    icon: 'topup',
  },
];

export const DEFAULT_INTENT: ParsedIntent = {
  action: 'transfer',
  actionLabel: 'Chuyển tiền qua danh bạ',
  recipientName: 'Con trai Kiên',
  recipientSubLabel: 'Con trai',
  recipientPhoneOrCode: '0908 ••• 412',
  amount: 500_000,
  note: 'Chuyển tiền cho con trai',
  rawCommand: 'Chuyển cho con trai Kiên 500 ngàn',
  confidence: 'high',
};

export const DEMO_VOICE_PHRASES: string[] = [
  'Chuyển cho con trai Kiên 500 ngàn',
  'Gửi thằng Út 200k',
  'Đóng tiền điện tháng này giúp bác',
  'Nạp điện thoại 100 ngàn',
];
