export type ActionType = 'transfer' | 'electric_bill' | 'water_bill' | 'topup';

export interface Contact {
  id: string;
  name: string;
  relationship: string;
  aliases: string[];
  phone: string;
  avatarEmoji: string;
}

export interface UtilityBill {
  id: string;
  type: 'electric_bill' | 'water_bill';
  provider: string;
  customerCode: string;
  period: string;
  amount: number;
  address: string;
}

export interface ParsedIntent {
  action: ActionType;
  actionLabel: string;
  recipientName: string;
  recipientSubLabel: string;
  recipientPhoneOrCode: string;
  amount: number;
  note?: string;
  rawCommand: string;
  confidence: 'high' | 'needs_amount' | 'needs_recipient';
}

export interface QuickSuggestion {
  id: string;
  title: string;
  subtitle: string;
  command: string;
  icon: 'transfer' | 'electric' | 'topup';
}

export type ScreenStep = 'home' | 'confirm' | 'success';

export interface TransactionRecord {
  id: string;
  intent: ParsedIntent;
  completedAt: string;
  newBalance: number;
}
