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

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechEnabledWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

const ARABIC_PATTERN = /[\u0600-\u06FF]/;

export function useSpeech(locale: string) {
  const [sttSupported, setSttSupported] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const queueRef = useRef<SpeechSynthesisUtterance[]>([]);
  const playingRef = useRef(false);

  useEffect(() => {
    const speechWindow = window as SpeechEnabledWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    setSttSupported(Boolean(Recognition));
    return () => {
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
      return;
    }
    playingRef.current = true;
    const advance = () => playNext();
    utterance.onend = advance;
    utterance.onerror = advance;
    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    queueRef.current = [];
    playingRef.current = false;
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

  const enableVoice = useCallback(() => {
    setVoiceEnabled(true);
  }, []);

  const toggleVoice = useCallback(() => {
    setVoiceEnabled((enabled) => {
      if (enabled) {
        queueRef.current = [];
        playingRef.current = false;
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
      }
      return !enabled;
    });
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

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

  const startListening = useCallback(
    (handlers: { onFinal: (text: string) => void }) => {
      const speechWindow = window as SpeechEnabledWindow;
      const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
      if (!Recognition) {
        return;
      }
      stopSpeaking();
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
              handlers.onFinal(finalText);
            }
          } else {
            interim += transcript;
          }
        }
        setInterimText(interim);
      };
      recognition.onerror = () => {
        setListening(false);
        setInterimText("");
      };
      recognition.onend = () => {
        recognitionRef.current = null;
        setListening(false);
        setInterimText("");
      };
      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    },
    [locale, stopSpeaking]
  );

  return {
    sttSupported,
    voiceEnabled,
    enableVoice,
    toggleVoice,
    listening,
    interimText,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    requestMicPermission
  };
}
