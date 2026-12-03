import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_INTENT, MOCK_CONTACTS, USER_PROFILE } from '../data/mockData';
import { CONFIRM_STAGE_HINT } from '../utils/intentMapper';
import { parseUserCommand } from '../utils/commandParser';
import { buildConfirmationSpeech, buildInsufficientBalanceSpeech } from '../utils/speech';
import { ConfirmationCard } from './ConfirmationCard';
import { SimpleHomeScreen } from './SimpleHomeScreen';
import { SuccessScreen } from './SuccessScreen';
import { TransferScreen } from './TransferScreen';
import { AmountEntryScreen } from './AmountEntryScreen';

// Tính năng dùng cho mọi lứa tuổi: không xưng hô "bác/con", không đuôi "ạ".
const HONORIFIC = /(^|[^\p{L}])(bác|Bác|cháu|Cháu|ạ)(?=$|[^\p{L}])|Con (đang|sẽ|chưa)/u;

const voice = {
  voiceEnabled: true,
  onToggleVoice: () => {},
  isListening: false,
  isStarting: false,
  isProcessing: false,
 
  speechRecognitionSupported: true,
  statusMessage: 'Sẵn sàng',
  speechError: null,
  showVoicePanel: true,
  onStartListening: () => {},
  onStopListening: () => {},
  onDismissVoice: () => {},
  onCommand: () => {},
};

describe('không dùng danh xưng', () => {
  it('trong các màn hình', () => {
    const screens = [
      createElement(SimpleHomeScreen, { ...voice, balance: 1, greetingName: USER_PROFILE.displayName, onSwitchToFull: () => {} }),
      createElement(TransferScreen, { ...voice, showVoicePanel: false, onBack: () => {}, onSelectRecipient: () => {} }),
      createElement(AmountEntryScreen, { ...voice, recipient: MOCK_CONTACTS[0], senderName: USER_PROFILE.displayName, onBack: () => {}, onSubmit: () => {}, onSpeakAmount: () => {} }),
      createElement(ConfirmationCard, {
        intent: DEFAULT_INTENT, balance: 1, completedRecord: null, insufficientBalance: true,
        onConfirm: () => {}, onReset: () => {},
       
      }),
      createElement(SuccessScreen, {
        record: { id: 'x', intent: DEFAULT_INTENT, completedAt: '', newBalance: 1 },
        senderName: USER_PROFILE.displayName, onHome: () => {}, onTransferMore: () => {}, onReplay: () => {},
      }),
    ];
    // Tên người thân trong danh bạ ("Cháu gái Thảo Vy") là dữ liệu, không phải danh xưng của app.
    const stripContacts = (html: string) =>
      MOCK_CONTACTS.reduce(
        (acc, c) => acc.split(c.name).join('').split(c.relationship).join(''),
        html
      );
    for (const s of screens) expect(stripContacts(renderToStaticMarkup(s))).not.toMatch(HONORIFIC);
  });

  it('trong câu trợ lý nói và nhắc', () => {
    const texts = [
      USER_PROFILE.displayName,
      CONFIRM_STAGE_HINT,
      buildConfirmationSpeech(DEFAULT_INTENT, 10_000_000),
      buildInsufficientBalanceSpeech(DEFAULT_INTENT),
      ...['', 'chuyển cho Kiên', 'chuyển 200 ngàn', 'xyz abc', 'nạp điện thoại'].map((t) => {
        const o = parseUserCommand(t);
        return o.ok === true ? o.intent.recipientName : o.message;
      }),
    ];
    for (const t of texts) expect(t).not.toMatch(HONORIFIC);
  });
});