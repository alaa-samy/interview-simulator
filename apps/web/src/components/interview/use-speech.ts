"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRecognitionAlternativeLike = {
  transcript: string;
};

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
};

type SpeechRecognitionErrorEventLike = {
  error: string;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechEnabledWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

type StartListeningHandlers = {
  onFinal: (text: string) => void;
  onError?: (code: string) => void;
};

const ARABIC_PATTERN = /[\u0600-\u06FF]/;
const PERMANENT_STT_ERRORS = new Set(["not-allowed", "service-not-allowed"]);
const RESTART_DELAY_MS = 300;

export function useSpeech(locale: string) {
  const [sttSupported, setSttSupported] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [speaking, setSpeaking] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const handlersRef = useRef<StartListeningHandlers | null>(null);
  const interimRef = useRef("");
  const desiredRef = useRef(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queueRef = useRef<SpeechSynthesisUtterance[]>([]);
  const playingRef = useRef(false);

  useEffect(() => {
    const speechWindow = window as SpeechEnabledWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    setSttSupported(Boolean(Recognition));
    return () => {
      desiredRef.current = false;
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
      }
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const playNext = useCallback(() => {
    if (!("speechSynthesis" in window)) {
      playingRef.current = false;
      return;
    }
    const utterance = queueRef.current.shift();
    if (!utterance) {
      playingRef.current = false;
      setSpeaking(false);
      return;
    }
    playingRef.current = true;
    setSpeaking(true);
    const advance = () => playNext();
    utterance.onend = advance;
    utterance.onerror = advance;
    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    queueRef.current = [];
    playingRef.current = false;
    setSpeaking(false);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!("speechSynthesis" in window) || text.trim().length === 0) {
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = ARABIC_PATTERN.test(text) ? "ar" : "en-US";
      queueRef.current.push(utterance);
      if (!playingRef.current) {
        playNext();
      }
    },
    [playNext]
  );

  const waitUntilSpeechDone = useCallback(async () => {
    while (playingRef.current) {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }, []);

  const enableVoice = useCallback(() => {
    setVoiceEnabled(true);
  }, []);

  const toggleVoice = useCallback(() => {
    setVoiceEnabled((enabled) => {
      if (enabled) {
        queueRef.current = [];
        playingRef.current = false;
        setSpeaking(false);
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
      }
      return !enabled;
    });
  }, []);

  function stopListening() {
    desiredRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    handlersRef.current = null;
    recognitionRef.current?.stop();
  }

  function startListening(handlers: StartListeningHandlers) {
    if (recognitionRef.current) {
      return;
    }
    const speechWindow = window as SpeechEnabledWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      return;
    }
    handlersRef.current = handlers;
    desiredRef.current = true;
    const recognition = new Recognition();
    recognition.lang = locale === "ar" ? "ar-EG" : "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        if (result.isFinal) {
          const finalText = transcript.trim();
          if (finalText.length > 0) {
            handlersRef.current?.onFinal(finalText);
          }
        } else {
          interim += transcript;
        }
      }
      interimRef.current = interim;
      setInterimText(interim);
    };
    recognition.onerror = (event) => {
      if (PERMANENT_STT_ERRORS.has(event.error)) {
        desiredRef.current = false;
        interimRef.current = "";
        setInterimText("");
        handlersRef.current?.onError?.(event.error);
      }
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
      interimRef.current = "";
      setInterimText("");
      if (desiredRef.current) {
        restartTimerRef.current = setTimeout(() => {
          restartTimerRef.current = null;
          if (desiredRef.current && !recognitionRef.current && handlersRef.current) {
            startListening(handlersRef.current);
          }
        }, RESTART_DELAY_MS);
      }
    };
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  const requestMicPermission = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    sttSupported,
    voiceEnabled,
    enableVoice,
    toggleVoice,
    listening,
    interimText,
    interimRef,
    speaking,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    waitUntilSpeechDone,
    requestMicPermission
  };
}
