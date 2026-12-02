import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((ev: Event) => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((ev: Event) => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export interface UseSpeechAssistantOptions {
  voiceEnabled: boolean;
  onFinalTranscript: (transcript: string) => void;
}

export function useSpeechAssistant({
  voiceEnabled,
  onFinalTranscript,
}: UseSpeechAssistantOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const latestTranscriptRef = useRef('');
  const onFinalTranscriptRef = useRef(onFinalTranscript);
  const hasDeliveredFinalRef = useRef(false);

  onFinalTranscriptRef.current = onFinalTranscript;

  const speechRecognitionSupported = Boolean(getSpeechRecognitionCtor());
  const speechSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stopSpeaking = useCallback(() => {
    if (!speechSynthesisSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [speechSynthesisSupported]);

  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled || !speechSynthesisSupported || !text.trim()) {
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'vi-VN';
      utterance.rate = 0.94;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const viVoice = voices.find((voice) =>
        voice.lang.toLowerCase().startsWith('vi')
      );
      if (viVoice) {
        utterance.voice = viVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [speechSynthesisSupported, voiceEnabled]
  );

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore if already stopped
      }
    }
  }, []);

  const startListening = useCallback(() => {
    setSpeechError(null);
    stopSpeaking();

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError(
        'Trình duyệt này chưa hỗ trợ Micro trực tiếp. Bác có thể dùng Chrome/Edge hoặc bấm câu mẫu bên dưới.'
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore cleanup errors
      }
    }

    const recognition = new Ctor();
    recognition.lang = 'vi-VN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    latestTranscriptRef.current = '';
    hasDeliveredFinalRef.current = false;
    setInterimTranscript('');

    recognition.onstart = () => {
      setIsStarting(false);
      setIsListening(true);
      setSpeechError(null);
    };

    recognition.onresult = (event) => {
      let combined = '';
      let finalChunk = '';

      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const phrase = result[0]?.transcript ?? '';
        combined += phrase;
        if (result.isFinal) {
          finalChunk += phrase;
        }
      }

      const display = combined.trim();
      latestTranscriptRef.current = display;
      setInterimTranscript(display);

      if (finalChunk.trim() && !hasDeliveredFinalRef.current) {
        hasDeliveredFinalRef.current = true;
        onFinalTranscriptRef.current(display);
      }
    };

    recognition.onerror = (event) => {
      setIsStarting(false);
      setIsListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setSpeechError('Bác hãy cho phép trình duyệt dùng Micro để nói nhé.');
      } else if (event.error === 'no-speech') {
        setSpeechError('Chưa nghe thấy giọng nói. Bác bấm nút Micro và nói lại gần máy hơn nhé.');
      } else if (event.error === 'audio-capture') {
        setSpeechError('Không tìm thấy Micro trên thiết bị. Bác có thể gõ chữ hoặc bấm nút gợi ý.');
      } else if (event.error !== 'aborted') {
        setSpeechError('Chưa nhận rõ giọng nói, bác thử nói lại hoặc gõ ngắn nhé.');
      }
    };

    recognition.onend = () => {
      setIsStarting(false);
      setIsListening(false);
      recognitionRef.current = null;
      const pending = latestTranscriptRef.current.trim();
      if (pending && !hasDeliveredFinalRef.current) {
        hasDeliveredFinalRef.current = true;
        onFinalTranscriptRef.current(pending);
      }
    };

    recognitionRef.current = recognition;
    setIsStarting(true);

    try {
      recognition.start();
    } catch {
      setIsStarting(false);
      setIsListening(false);
      setSpeechError('Không thể bật Micro lúc này. Bác thử lại nhé.');
    }
  }, [stopSpeaking]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup errors
        }
      }
      if (speechSynthesisSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSynthesisSupported]);

  return {
    isListening,
    isStarting,
    isSpeaking,
    interimTranscript,
    speechError,
    speechRecognitionSupported,
    speechSynthesisSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    clearSpeechError: () => setSpeechError(null),
  };
}
