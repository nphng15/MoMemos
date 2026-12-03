import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  checkHealth,
  understand,
  type IntentStage,
  type PendingSlots,
} from './api/assistantApi';
import { ConfirmationCard } from './components/ConfirmationCard';
import { HomeScreen } from './components/HomeScreen';
import { SimpleHomeScreen } from './components/SimpleHomeScreen';
import { SuccessScreen } from './components/SuccessScreen';
import { TransferScreen } from './components/TransferScreen';
import { AmountEntryScreen } from './components/AmountEntryScreen';
import { PinSheet, isValidPin } from './components/PinSheet';
import {
  DEFAULT_INTENT,
  MOCK_CONTACTS,
  INITIAL_BALANCE,
  USER_PROFILE,
} from './data/mockData';
import { useServerRecorder } from './hooks/useServerRecorder';
import { useSpeechAssistant } from './hooks/useSpeechAssistant';
import type {
  Contact,
  ParsedIntent,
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
  'Sẵn sàng';

const CANCELLED_MESSAGE = 'Đã hủy yêu cầu.';
const HOME_CONFIRM_HINT =
  'Hãy thử nói: "Chuyển cho con trai Kiên 500 ngàn", "Đóng tiền điện" hoặc "Nạp điện thoại".';

// Sau khi ASR máy chủ báo lỗi, chờ chừng này rồi mới hỏi lại /api/health.
const ASR_RECHECK_COOLDOWN_MS = 30_000;

const HOME_MODE_KEY = 'momo.homeMode';

// Thời gian giả lập xử lý giao dịch sau khi nhập đúng PIN.
const PAYING_MS = 1_500;
const PIN_PROMPT = 'Vui lòng nhập mã PIN để xác nhận.';

/** Thứ tự các màn trong luồng, dùng để biết đang đi tới hay quay lại. */
const SCREEN_DEPTH: Record<string, number> = { home: 0, transfer: 1, amount: 2, confirm: 3, success: 4 };

/** Mặc định mở giao diện tối giản; nhớ lựa chọn giữa các lần mở app. */
function readHomeMode(): 'simple' | 'full' {
  try {
    return window.localStorage.getItem(HOME_MODE_KEY) === 'full' ? 'full' : 'simple';
  } catch {
    return 'simple';
  }
}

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
  const [transferOpen, setTransferOpen] = useState(false);
  // Sau khi bấm/nói Xác nhận: nhập PIN, rồi chờ xử lý giao dịch.
  const [authStage, setAuthStage] = useState<'idle' | 'pin' | 'paying'>('idle');
  const [payIntent, setPayIntent] = useState<ParsedIntent | null>(null);
  const payTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [transferRecipient, setTransferRecipient] = useState<Contact | null>(null);
  const navRef = useRef<{ key: string; depth: number; dir: 'forward' | 'back' }>({
    key: '',
    depth: 0,
    dir: 'forward',
  });
  const [homeMode, setHomeMode] = useState<'simple' | 'full'>(readHomeMode);
  const switchHomeMode = (mode: 'simple' | 'full') => {
    setHomeMode(mode);
    try {
      window.localStorage.setItem(HOME_MODE_KEY, mode);
    } catch {
      // Trình duyệt chặn lưu trữ: vẫn đổi giao diện trong phiên này.
    }
  };
  const [step, setStep] = useState<Exclude<ScreenStep, 'success'>>('home');

  const [voiceStatusText, setVoiceStatusText] = useState<string>(DEFAULT_VOICE_STATUS);

  const [activeIntent, setActiveIntent] = useState<ParsedIntent>(DEFAULT_INTENT);
  const [completedRecord, setCompletedRecord] = useState<TransactionRecord | null>(null);

  // Server-side ASR chỉ dùng khi /api/health báo asr_ready.
  const [asrReady, setAsrReady] = useState<boolean>(false);
  const [recorderError, setRecorderError] = useState<string | null>(null);
  const [isUnderstanding, setIsUnderstanding] = useState<boolean>(false);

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

  /** Bước xác thực trước khi chuyển: mở bảng nhập PIN (số dư không đủ thì báo luôn). */
  const requestPin = (intent: ParsedIntent) => {
    if (intent.amount > balance) {
      handleConfirmTransaction(intent);
      return;
    }
    setPayIntent(intent);
    setAuthStage('pin');
    speak(PIN_PROMPT);
  };

  const submitPin = (pin: string): boolean => {
    if (!isValidPin(pin)) {
      speak('Mã PIN không đúng. Vui lòng nhập lại.');
      return false;
    }
    const intent = payIntent;
    setAuthStage('paying');
    payTimerRef.current = setTimeout(() => {
      payTimerRef.current = null;
      setAuthStage('idle');
      setPayIntent(null);
      if (intent) handleConfirmTransaction(intent);
    }, PAYING_MS);
    return true;
  };

  useEffect(
    () => () => {
      if (payTimerRef.current) clearTimeout(payTimerRef.current);
    },
    []
  );

  const handleResetToHome = useCallback(() => {
    invalidatePendingRequests();
    cancelRecorder();
    stopSpeaking();
    stopListening();
    clearSpeechError();
    pendingRef.current = null;
    setRecorderError(null);
    setCompletedRecord(null);
    setVoiceStatusText(DEFAULT_VOICE_STATUS);
    setStep('home');
    setTransferOpen(false);
    setTransferRecipient(null);
    if (payTimerRef.current) clearTimeout(payTimerRef.current);
    payTimerRef.current = null;
    setAuthStage('idle');
    setPayIntent(null);
  }, [cancelRecorder, clearSpeechError, invalidatePendingRequests, stopListening, stopSpeaking]);

  const applyOutcome = (
    outcome: MappedIntentOutcome,
    rawText: string,
    stage: IntentStage,
    intentAtRequest: ParsedIntent
  ) => {
    if (outcome.ok === 'confirm') {
      if (stage === 'confirm') {
        requestPin(intentAtRequest);
        return;
      }
      // Không có giao dịch nào đang chờ xác nhận.
      setVoiceStatusText(HOME_CONFIRM_HINT);
      speak(HOME_CONFIRM_HINT);
      return;
    }

    if (outcome.ok === 'cancel') {
      pendingRef.current = null;
      if (stage === 'confirm') {
        handleResetToHome();
      }
      setVoiceStatusText(CANCELLED_MESSAGE);
      speak(CANCELLED_MESSAGE);
      return;
    }

    if (outcome.ok) {
      pendingRef.current = null;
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

    if (outcome.reason === 'missing_amount') {
      pendingRef.current = {
        recipient_id: outcome.partialRecipient?.id ?? null,
        amount: null,
      };
    } else if (outcome.reason === 'missing_recipient') {
      pendingRef.current = {
        recipient_id: null,
        amount: outcome.partialAmount ?? null,
      };
    }
    setVoiceStatusText(outcome.message);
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
      // BE không trả lời và người dùng chỉ nói số tiền cho người đã chọn: ghép lại với người nhận.
      const pendingId = pendingRef.current?.recipient_id;
      const pendingContact = MOCK_CONTACTS.find((c) => c.id === pendingId);
      if (stage === 'home' && outcome.ok === false && pendingContact) {
        const retry = parseUserCommand(`Chuyển cho ${pendingContact.name} ${text}`);
        if (retry.ok === true) outcome = retry;
      }
    }

    setIsUnderstanding(false);
    applyOutcome(outcome, text, stage, intentAtRequest);
  };

  onTranscriptHandlerRef.current = (transcript: string) => {
    setRecorderError(null);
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
      if (check.stopped) return; // người dùng đã bấm dừng trong lúc chờ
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

  // Chữ chạy trong lúc nói: ASR máy chủ gửi từng phần; Web Speech có sẵn interim.
  const liveTranscript = asrReady ? recorder.partialTranscript : interimTranscript;

  const activeStatusMessage = isBusy
    ? 'Đang xử lý, vui lòng chờ…'
    : micListening
      ? 'Đang lắng nghe...'
      : voiceStatusText;

  // Hướng chuyển trang: đi sâu hơn trong luồng → trượt từ phải; quay lại → trượt từ trái.
  const screenKey = completedRecord
    ? 'success'
    : step !== 'home'
      ? 'confirm'
      : transferRecipient
        ? 'amount'
        : transferOpen
          ? 'transfer'
        : `home-${homeMode}`;
  const depth = SCREEN_DEPTH[screenKey.startsWith('home') ? 'home' : screenKey];
  if (navRef.current.key !== screenKey) {
    // Chỉ tính lại khi đổi màn; render lặp (StrictMode) giữ nguyên hướng cũ.
    navRef.current = {
      key: screenKey,
      depth,
      dir: depth < navRef.current.depth ? 'back' : 'forward',
    };
  }
  const wrap = (screen: ReactNode) => (
    <div data-nav={navRef.current.dir} className="contents">
      {screen}
    </div>
  );

  if (completedRecord) {
    const done = completedRecord.intent;
    return wrap(
      <SuccessScreen
        record={completedRecord}
        senderName={USER_PROFILE.displayName}
        onHome={handleResetToHome}
        onTransferMore={() => {
          handleResetToHome();
          setTransferOpen(true);
        }}
        onReplay={() =>
          speak(`Giao dịch thành công. Đã chuyển ${formatCurrencyVND(done.amount)} cho ${done.recipientName}. Số dư còn ${formatCurrencyVND(completedRecord.newBalance)}.`)
        }
      />
    );
  }

  if (step !== 'home') {
    return wrap(
      <ConfirmationCard
        intent={activeIntent}
        balance={balance}
        completedRecord={completedRecord}
        insufficientBalance={activeIntent.amount > balance}
        isPaying={authStage === 'paying'}
        pinSheet={
          authStage === 'pin' ? (
            <PinSheet
              onSubmit={submitPin}
              onClose={() => {
                setAuthStage('idle');
                setPayIntent(null);
              }}
            />
          ) : null
        }
        onConfirm={() => {
          invalidatePendingRequests();
          cancelRecorder();
          requestPin(activeIntent);
        }}
        onReset={handleResetToHome}
      />
    );
  }

  // Bảng trợ lý mở khi đang nghe/xử lý, hoặc khi trợ lý cần hỏi lại.
  const showVoicePanel =
    micActive || isBusy || Boolean(recorderError ?? speechError) || voiceStatusText !== DEFAULT_VOICE_STATUS;

  const homeProps = {
    balance,
    voiceEnabled,
    onToggleVoice: handleToggleVoice,
    isListening: micListening,
    isStarting: micStarting,
    isProcessing: isBusy,
    speechRecognitionSupported: asrReady || speechRecognitionSupported,
    statusMessage: activeStatusMessage,
    liveTranscript,
    speechError: recorderError ?? speechError,
    showVoicePanel,
    onStartListening: () => void startMic(),
    onStopListening: stopMic,
    onDismissVoice: () => {
      if (micActive) stopMic();
      clearSpeechError();
      setRecorderError(null);
      setVoiceStatusText(DEFAULT_VOICE_STATUS);
    },
    onCommand: (command: string) => {
      clearSpeechError();
      void processCommand(command);
    },
  };

  if (transferRecipient) {
    const contact = transferRecipient;
    return wrap(
      <AmountEntryScreen
        {...homeProps}
        recipient={contact}
        senderName={USER_PROFILE.displayName}
        onBack={() => {
          homeProps.onDismissVoice();
          pendingRef.current = null;
          setTransferRecipient(null);
        }}
        onSubmit={(amount) => void processCommand(`Chuyển cho ${contact.name} ${amount} đồng`)}
        onSpeakAmount={() => {
          // Đã biết người nhận: lượt nói tiếp theo chỉ cần số tiền.
          pendingRef.current = { recipient_id: contact.id, amount: null };
          setVoiceStatusText(`Chuyển cho ${contact.name} bao nhiêu tiền?`);
          void startMic();
        }}
      />
    );
  }

  if (transferOpen) {
    return wrap(
      <TransferScreen
        {...homeProps}
        onBack={() => {
          homeProps.onDismissVoice();
          pendingRef.current = null;
          setTransferOpen(false);
        }}
        onSelectRecipient={setTransferRecipient}
      />
    );
  }

  const openTransfer = () => setTransferOpen(true);

  if (homeMode === 'simple') {
    return wrap(
      <SimpleHomeScreen
        {...homeProps}
        greetingName={USER_PROFILE.displayName}
        onSwitchToFull={() => switchHomeMode('full')}
        onOpenTransfer={openTransfer}
      />
    );
  }

  return wrap(
    <HomeScreen
      {...homeProps}
      onSwitchToSimple={() => switchHomeMode('simple')}
      onOpenTransfer={openTransfer}
    />
  );
}

export default App;
