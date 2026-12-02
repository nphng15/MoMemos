import { useCallback, useRef, useState } from 'react';
import { ConfirmationCard } from './components/ConfirmationCard';
import { MicButton } from './components/MicButton';
import { PhoneFrame } from './components/PhoneFrame';
import { QuickSuggestions } from './components/QuickSuggestions';
import { QuickTextInput } from './components/QuickTextInput';
import {
  DEFAULT_INTENT,
  INITIAL_BALANCE,
  MOCK_CONTACTS,
  USER_PROFILE,
} from './data/mockData';
import { useSpeechAssistant } from './hooks/useSpeechAssistant';
import type {
  Contact,
  ParsedIntent,
  QuickSuggestion,
  ScreenStep,
  TransactionRecord,
} from './types/assistant';
import {
  isVoiceCancelCommand,
  isVoiceConfirmCommand,
  parseUserCommand,
} from './utils/commandParser';
import { formatCurrencyVND, numberToVietnameseWords } from './utils/formatters';

const DEFAULT_VOICE_STATUS =
  'Bấm giữ nút hồng và nói: "Chuyển cho con trai Kiên 500 ngàn"';

function buildConfirmationSpeech(intent: ParsedIntent): string {
  const words = numberToVietnameseWords(intent.amount);
  return `${intent.actionLabel} cho ${intent.recipientName}, số tiền ${words}. Bác nói Đúng rồi hoặc bấm nút màu xanh để chuyển ngay.`;
}

export function App() {
  const [balance, setBalance] = useState<number>(INITIAL_BALANCE);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [step, setStep] = useState<Exclude<ScreenStep, 'success'>>('home');

  const [commandInput, setCommandInput] = useState<string>('');
  const [voiceStatusText, setVoiceStatusText] = useState<string>(DEFAULT_VOICE_STATUS);
  const [helperMessage, setHelperMessage] = useState<string | null>(null);
  const [missingType, setMissingType] = useState<
    'none' | 'missing_amount' | 'missing_recipient' | 'other'
  >('none');
  const [partialRecipient, setPartialRecipient] = useState<Contact | undefined>();
  const [partialAmount, setPartialAmount] = useState<number | undefined>();

  const [activeIntent, setActiveIntent] = useState<ParsedIntent>(DEFAULT_INTENT);
  const [completedRecord, setCompletedRecord] = useState<TransactionRecord | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const onTranscriptHandlerRef = useRef<(transcript: string) => void>(() => {});

  const {
    isListening,
    interimTranscript,
    speechError,
    speechRecognitionSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    clearSpeechError,
  } = useSpeechAssistant({
    voiceEnabled,
    onFinalTranscript: (transcript) => onTranscriptHandlerRef.current(transcript),
  });

  const handleConfirmTransaction = useCallback(
    (intentToExecute: ParsedIntent) => {
      if (intentToExecute.amount > balance) {
        return;
      }

      const nextBalance = balance - intentToExecute.amount;
      const now = new Date();
      const completedAt = now.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const record: TransactionRecord = {
        id: `MM${String(now.getTime()).slice(-6)}`,
        intent: intentToExecute,
        completedAt: `${completedAt} • ${now.toLocaleDateString('vi-VN')}`,
        newBalance: nextBalance,
      };

      setBalance(nextBalance);
      setCompletedRecord(record);
      speak(`Đã hoàn tất giao dịch ${formatCurrencyVND(intentToExecute.amount)}`);
    },
    [balance, speak]
  );

  const handleResetToHome = useCallback(() => {
    stopSpeaking();
    stopListening();
    clearSpeechError();
    setCommandInput('');
    setHelperMessage(null);
    setMissingType('none');
    setCompletedRecord(null);
    setVoiceStatusText(DEFAULT_VOICE_STATUS);
    setStep('home');
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [clearSpeechError, stopListening, stopSpeaking]);

  const processCommand = useCallback(
    (rawText: string) => {
      const outcome = parseUserCommand(rawText);

      if (outcome.ok) {
        setHelperMessage(null);
        setMissingType('none');
        setPartialRecipient(undefined);
        setPartialAmount(undefined);
        setCompletedRecord(null);
        setActiveIntent(outcome.intent);
        setVoiceStatusText(`Đã hiểu yêu cầu: "${rawText.trim()}"`);
        setStep('confirm');
        speak(buildConfirmationSpeech(outcome.intent));
        return;
      }

      setHelperMessage(outcome.message);
      if (outcome.reason === 'missing_amount') {
        setMissingType('missing_amount');
        setPartialRecipient(outcome.partialRecipient);
        setPartialAmount(undefined);
      } else if (outcome.reason === 'missing_recipient') {
        setMissingType('missing_recipient');
        setPartialRecipient(undefined);
        setPartialAmount(outcome.partialAmount);
      } else {
        setMissingType('other');
        setPartialRecipient(undefined);
        setPartialAmount(undefined);
      }
      speak(outcome.message);
    },
    [speak]
  );

  onTranscriptHandlerRef.current = (transcript: string) => {
    if (step === 'confirm' && !completedRecord) {
      if (isVoiceConfirmCommand(transcript)) {
        handleConfirmTransaction(activeIntent);
        return;
      }
      if (isVoiceCancelCommand(transcript)) {
        handleResetToHome();
        return;
      }
    }

    setCommandInput(transcript);
    setVoiceStatusText(`Đã nghe: "${transcript}"`);
    processCommand(transcript);
  };

  const handleToggleVoice = () => {
    if (voiceEnabled) {
      stopSpeaking();
    }
    setVoiceEnabled((prev) => !prev);
  };

  const handleSelectSuggestion = (suggestion: QuickSuggestion) => {
    clearSpeechError();
    setCommandInput('');
    processCommand(suggestion.command);
  };

  const handleQuickPickAmount = (amountText: string) => {
    if (!partialRecipient) return;
    const composed = `Chuyển cho ${partialRecipient.name} ${amountText}`;
    setCommandInput(composed);
    processCommand(composed);
  };

  const handleQuickPickContact = (contact: Contact) => {
    const amountSuffix = partialAmount ? ` ${partialAmount}` : '';
    const composed = `Chuyển cho ${contact.name}${amountSuffix}`;
    setCommandInput(composed);
    processCommand(composed);
  };

  const activeStatusMessage = isListening
    ? interimTranscript
      ? `Đang nghe: "${interimTranscript}"`
      : 'Bác cứ nói chậm rãi, con đang lắng nghe ạ.'
    : voiceStatusText;

  return (
    <PhoneFrame
      balance={balance}
      voiceEnabled={voiceEnabled}
      onToggleVoice={handleToggleVoice}
      greeting={USER_PROFILE.greeting}
      userName={USER_PROFILE.displayName}
    >
      {step === 'home' ? (
        <>
          <QuickTextInput
            inputRef={inputRef}
            value={commandInput}
            onChange={(val) => {
              setCommandInput(val);
              if (helperMessage) {
                setHelperMessage(null);
                setMissingType('none');
              }
            }}
            onSubmit={processCommand}
            helperMessage={helperMessage}
            missingType={missingType}
            partialRecipient={partialRecipient}
            contacts={MOCK_CONTACTS}
            onQuickPickAmount={handleQuickPickAmount}
            onQuickPickContact={handleQuickPickContact}
          />

          <MicButton
            isListening={isListening}
            speechRecognitionSupported={speechRecognitionSupported}
            statusMessage={activeStatusMessage}
            speechError={speechError}
            onStartListening={startListening}
            onStopListening={stopListening}
            onSimulatePhrase={(phrase) => {
              setCommandInput(phrase);
              setVoiceStatusText(`Đã nghe: "${phrase}"`);
              processCommand(phrase);
            }}
          />

          <QuickSuggestions onSelectSuggestion={handleSelectSuggestion} />
        </>
      ) : (
        <ConfirmationCard
          intent={activeIntent}
          completedRecord={completedRecord}
          insufficientBalance={activeIntent.amount > balance}
          isListeningConfirm={isListening}
          onConfirm={() => handleConfirmTransaction(activeIntent)}
          onReset={handleResetToHome}
          onReplayVoice={() => speak(buildConfirmationSpeech(activeIntent))}
          onToggleVoiceConfirm={() => {
            if (isListening) {
              stopListening();
            } else {
              startListening();
            }
          }}
        />
      )}
    </PhoneFrame>
  );
}

export default App;
