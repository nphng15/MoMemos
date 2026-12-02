import { useCallback, useEffect, useRef, useState } from 'react';
import {
  checkHealth,
  understand,
  type IntentStage,
  type PendingSlots,
} from './api/assistantApi';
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
import { useServerRecorder } from './hooks/useServerRecorder';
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
import { shouldUseServerAsr } from './utils/asrMode';
import { formatCurrencyVND } from './utils/formatters';
import {
  CONFIRM_STAGE_HINT,
  mapIntentResult,
  pendingFromIntent,
  type MappedIntentOutcome,
} from './utils/intentMapper';
import { buildConfirmationSpeech, buildInsufficientBalanceSpeech } from './utils/speech';

const DEFAULT_VOICE_STATUS =
  'Bấm nút hồng rồi nói: "Chuyển cho con trai Kiên 500 ngàn". Nói xong bấm lần nữa.';

const CANCELLED_MESSAGE = 'Đã huỷ. Bác cần gì thêm cứ nói nhé.';
const HOME_CONFIRM_HINT =
  'Bác thử nói hoặc gõ ngắn gọn như: "Chuyển cho con trai Kiên 500 ngàn", "Đóng tiền điện" hoặc "Nạp điện thoại 100 ngàn".';

// Sau khi ASR máy chủ báo lỗi, chờ chừng này rồi mới hỏi lại /api/health.
const ASR_RECHECK_COOLDOWN_MS = 30_000;

/** Fallback khi BE không trả lời: dùng bộ phân tích cục bộ. */
function understandLocally(text: string, stage: IntentStage): MappedIntentOutcome {
  if (stage === 'confirm') {
    // Huỷ được kiểm tra TRƯỚC xác nhận.
    if (isVoiceCancelCommand(text)) return { ok: 'cancel' };
    if (isVoiceConfirmCommand(text)) return { ok: 'confirm' };
  }
  return parseUserCommand(text);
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

  // Server-side ASR chỉ dùng khi /api/health báo asr_ready.
  const [asrReady, setAsrReady] = useState<boolean>(false);
  const [recorderError, setRecorderError] = useState<string | null>(null);
  const [isUnderstanding, setIsUnderstanding] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const onTranscriptHandlerRef = useRef<(transcript: string) => void>(() => {});
  // Mỗi lệnh mới tăng id; kết quả của lệnh cũ về sau sẽ bị bỏ qua.
  const requestIdRef = useRef(0);
  // Thông tin còn dở từ lượt trước (ví dụ đã biết người nhận, chưa biết số tiền).
  const pendingRef = useRef<PendingSlots | null>(null);
  // Đang hỏi lại /api/health lúc bấm micro; bấm dừng trong lúc đó thì không ghi âm nữa.
  const micCheckRef = useRef<{ stopped: boolean } | null>(null);
  const asrUnavailableAtRef = useRef(0);
  const [checkingMic, setCheckingMic] = useState(false);

  const {
    isListening,
    isStarting: speechStarting,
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

  const recorder = useServerRecorder({
    onTranscript: (transcript) => onTranscriptHandlerRef.current(transcript),
    onError: (message, kind) => {
      if (kind === 'unavailable') {
        // Máy chủ ASR hỏng/không phản hồi → dùng Web Speech API cho phần còn lại của phiên.
        setAsrReady(false);
        asrUnavailableAtRef.current = Date.now();
      }
      setRecorderError(message);
      speak(message);
    },
  });
  const cancelRecorder = recorder.cancel;

  useEffect(() => {
    let alive = true;
    void checkHealth().then((health) => {
      if (alive && health?.asr_ready) setAsrReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const invalidatePendingRequests = useCallback(() => {
    requestIdRef.current += 1;
    setIsUnderstanding(false);
  }, []);

  const handleConfirmTransaction = useCallback(
    (intentToExecute: ParsedIntent) => {
      if (intentToExecute.amount > balance) {
        // Người khiếm thị không thấy cảnh báo đỏ trên thẻ: phải nói ra.
        speak(buildInsufficientBalanceSpeech(intentToExecute));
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

      pendingRef.current = null;
      setBalance(nextBalance);
      setCompletedRecord(record);
      speak(`Đã hoàn tất giao dịch ${formatCurrencyVND(intentToExecute.amount)}`);
    },
    [balance, speak]
  );

  const handleResetToHome = useCallback(() => {
    invalidatePendingRequests();
    cancelRecorder();
    stopSpeaking();
    stopListening();
    clearSpeechError();
    pendingRef.current = null;
    setRecorderError(null);
    setCommandInput('');
    setHelperMessage(null);
    setMissingType('none');
    setCompletedRecord(null);
    setVoiceStatusText(DEFAULT_VOICE_STATUS);
    setStep('home');
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [cancelRecorder, clearSpeechError, invalidatePendingRequests, stopListening, stopSpeaking]);

  const applyOutcome = (
    outcome: MappedIntentOutcome,
    rawText: string,
    stage: IntentStage,
    intentAtRequest: ParsedIntent
  ) => {
    if (outcome.ok === 'confirm') {
      if (stage === 'confirm') {
        handleConfirmTransaction(intentAtRequest);
        return;
      }
      // Không có giao dịch nào đang chờ xác nhận.
      setHelperMessage(HOME_CONFIRM_HINT);
      setMissingType('other');
      speak(HOME_CONFIRM_HINT);
      return;
    }

    if (outcome.ok === 'cancel') {
      pendingRef.current = null;
      if (stage === 'confirm') {
        handleResetToHome();
      } else {
        setHelperMessage(null);
        setMissingType('none');
        setPartialRecipient(undefined);
        setPartialAmount(undefined);
      }
      setVoiceStatusText(CANCELLED_MESSAGE);
      speak(CANCELLED_MESSAGE);
      return;
    }

    if (outcome.ok) {
      pendingRef.current = null;
      setHelperMessage(null);
      setMissingType('none');
      setPartialRecipient(undefined);
      setPartialAmount(undefined);
      setCompletedRecord(null);
      setActiveIntent(outcome.intent);
      setVoiceStatusText(`Đã hiểu yêu cầu: "${rawText.trim()}"`);
      setStep('confirm');
      speak(buildConfirmationSpeech(outcome.intent, balance));
      return;
    }

    // Thất bại khi đang ở màn xác nhận mà không phải yêu cầu mới dở dang:
    // giữ nguyên thẻ xác nhận, nhắc cách trả lời.
    if (
      stage === 'confirm' &&
      outcome.reason !== 'missing_amount' &&
      outcome.reason !== 'missing_recipient'
    ) {
      const message = outcome.reason === 'unknown_intent' ? CONFIRM_STAGE_HINT : outcome.message;
      setVoiceStatusText(message);
      speak(message);
      return;
    }

    if (stage === 'confirm') {
      setStep('home');
    }

    setHelperMessage(outcome.message);
    if (outcome.reason === 'missing_amount') {
      pendingRef.current = {
        recipient_id: outcome.partialRecipient?.id ?? null,
        amount: null,
      };
      setMissingType('missing_amount');
      setPartialRecipient(outcome.partialRecipient);
      setPartialAmount(undefined);
    } else if (outcome.reason === 'missing_recipient') {
      pendingRef.current = {
        recipient_id: null,
        amount: outcome.partialAmount ?? null,
      };
      setMissingType('missing_recipient');
      setPartialRecipient(undefined);
      setPartialAmount(outcome.partialAmount);
    } else {
      setMissingType('other');
      setPartialRecipient(undefined);
      setPartialAmount(undefined);
    }
    speak(outcome.message);
  };

  const processCommand = async (rawText: string) => {
    const text = rawText.trim();
    const stage: IntentStage = step === 'confirm' && !completedRecord ? 'confirm' : 'home';
    const intentAtRequest = activeIntent;
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;

    if (!text) {
      setIsUnderstanding(false);
      applyOutcome(parseUserCommand(rawText), rawText, stage, intentAtRequest);
      return;
    }

    setIsUnderstanding(true);
    let outcome: MappedIntentOutcome;
    try {
      // Ở thẻ xác nhận chuyển tiền: gửi người nhận + số tiền của thẻ để "đổi thành 200k"
      // tạo thẻ mới cho cùng người nhận (vẫn phải xác nhận lại).
      const pending =
        stage === 'confirm' ? pendingFromIntent(intentAtRequest) : pendingRef.current;
      const result = await understand(text, stage, pending);
      if (requestId !== requestIdRef.current) return;
      outcome = mapIntentResult(result, text);
    } catch {
      if (requestId !== requestIdRef.current) return;
      outcome = understandLocally(text, stage);
    }

    setIsUnderstanding(false);
    applyOutcome(outcome, text, stage, intentAtRequest);
  };

  onTranscriptHandlerRef.current = (transcript: string) => {
    setRecorderError(null);
    setCommandInput(transcript);
    setVoiceStatusText(`Đã nghe: "${transcript}"`);
    void processCommand(transcript);
  };

  const isBusy = recorder.isProcessing || isUnderstanding;
  const micListening = asrReady ? recorder.isRecording : isListening;
  // Đang bật micro (hỏi lại health / xin quyền micro): bấm lúc này là dừng.
  const micStarting = checkingMic || (asrReady ? recorder.isStarting : speechStarting);
  const micActive = micListening || micStarting;

  const startMic = async () => {
    if (isBusy || micCheckRef.current) return;
    setRecorderError(null);
    clearSpeechError();
    let useServer = asrReady;
    if (!asrReady) {
      // Trang có thể mở trước khi BE tải xong model: hỏi lại /api/health (≤ 1,5 s).
      const check = { stopped: false };
      micCheckRef.current = check;
      setCheckingMic(true);
      useServer = await shouldUseServerAsr(
        false,
        checkHealth,
        Date.now() - asrUnavailableAtRef.current < ASR_RECHECK_COOLDOWN_MS
      );
      micCheckRef.current = null;
      setCheckingMic(false);
      if (check.stopped) return; // bác đã bấm dừng trong lúc chờ
      if (useServer) setAsrReady(true);
    }
    if (useServer) {
      stopSpeaking();
      void recorder.start();
    } else {
      startListening();
    }
  };

  const stopMic = () => {
    if (micCheckRef.current) {
      micCheckRef.current.stopped = true;
      return;
    }
    if (asrReady) {
      recorder.stop();
    } else {
      stopListening();
    }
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
    void processCommand(suggestion.command);
  };

  const handleQuickPickAmount = (amountText: string) => {
    if (!partialRecipient) return;
    const composed = `Chuyển cho ${partialRecipient.name} ${amountText}`;
    setCommandInput(composed);
    void processCommand(composed);
  };

  const handleQuickPickContact = (contact: Contact) => {
    const amountSuffix = partialAmount ? ` ${partialAmount}` : '';
    const composed = `Chuyển cho ${contact.name}${amountSuffix}`;
    setCommandInput(composed);
    void processCommand(composed);
  };

  const activeStatusMessage = isBusy
    ? 'Con đang xử lý, bác chờ một chút nhé.'
    : micListening
      ? !asrReady && interimTranscript
        ? `Đang nghe: "${interimTranscript}"`
        : 'Bác cứ nói chậm rãi, con đang lắng nghe ạ. Nói xong bác bấm nút lần nữa.'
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
            onSubmit={(text) => void processCommand(text)}
            helperMessage={helperMessage}
            missingType={missingType}
            partialRecipient={partialRecipient}
            contacts={MOCK_CONTACTS}
            onQuickPickAmount={handleQuickPickAmount}
            onQuickPickContact={handleQuickPickContact}
          />

          <MicButton
            isListening={micListening}
            isStarting={micStarting}
            isProcessing={isBusy}
            speechRecognitionSupported={asrReady || speechRecognitionSupported}
            statusMessage={activeStatusMessage}
            speechError={recorderError ?? speechError}
            onStartListening={() => void startMic()}
            onStopListening={stopMic}
            onSimulatePhrase={(phrase) => {
              setCommandInput(phrase);
              setVoiceStatusText(`Đã nghe: "${phrase}"`);
              void processCommand(phrase);
            }}
          />

          <QuickSuggestions onSelectSuggestion={handleSelectSuggestion} />
        </>
      ) : (
        <ConfirmationCard
          intent={activeIntent}
          completedRecord={completedRecord}
          insufficientBalance={activeIntent.amount > balance}
          isListeningConfirm={micActive}
          isProcessing={isBusy}
          onConfirm={() => {
            invalidatePendingRequests();
            cancelRecorder();
            handleConfirmTransaction(activeIntent);
          }}
          onReset={handleResetToHome}
          onReplayVoice={() => speak(buildConfirmationSpeech(activeIntent, balance))}
          onToggleVoiceConfirm={() => {
            if (micActive) {
              stopMic();
            } else {
              void startMic();
            }
          }}
        />
      )}
    </PhoneFrame>
  );
}

export default App;
