"use client";

import React, { useState } from "react";
import { Mic, MicOff, Square, Volume2 } from "lucide-react";
import { useApp } from "./AppProvider";
import { getSpeechLocale } from "@/i18n";

export function speakText(text: string, lang: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = getSpeechLocale(lang);
  utter.rate = 0.92;
  utter.pitch = 1.0;
  window.speechSynthesis.speak(utter);
}

export function SpeakButton({
  text,
  label,
  className = "",
  compact = false,
}: {
  text: string;
  label?: string;
  className?: string;
  compact?: boolean;
}) {
  const { language, dict } = useApp();
  const [speaking, setSpeaking] = useState(false);

  const handleToggle = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = getSpeechLocale(language);
    utter.rate = 0.92;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label || dict.common.listen}
      className={`inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 font-bold shadow-sm transition active:scale-95 ${
        speaking
          ? "border-red-600 bg-red-600 text-white"
          : "border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800"
      } ${compact ? "px-4 py-2 text-base" : "px-5 py-3 text-lg"} ${className}`}
    >
      {speaking ? <Square className="h-6 w-6 fill-current" /> : <Volume2 className="h-6 w-6" />}
      <span>{speaking ? dict.common.stopListening : label || dict.common.listen}</span>
    </button>
  );
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function MicButton({
  onResult,
  className = "",
}: {
  onResult: (transcript: string) => void;
  className?: string;
}) {
  const { language, dict } = useApp();
  const [listening, setListening] = useState(false);
  const [unsupported, setUnsupported] = useState(false);

  const handleMic = () => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setUnsupported(true);
      return;
    }

    const recognition = new SR();
    recognition.lang = getSpeechLocale(language);
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || "";
      if (text) onResult(text);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    setListening(true);
    recognition.start();
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleMic}
        aria-label={dict.common.speak}
        className={`inline-flex min-h-[56px] min-w-[56px] items-center justify-center gap-2 rounded-2xl border-2 px-5 py-3 text-lg font-bold shadow-md transition active:scale-95 ${
          listening
            ? "animate-pulse border-red-600 bg-red-600 text-white"
            : "border-amber-600 bg-amber-500 text-slate-950 hover:bg-amber-400"
        } ${className}`}
      >
        {listening ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
        <span>{listening ? (language === "hi" ? "सुन रहे हैं..." : "Listening...") : dict.common.speak}</span>
      </button>
      {unsupported && (
        <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
          {language === "hi"
            ? "इस ब्राउज़र में माइक उपलब्ध नहीं है — कृपया लिखकर पूछें।"
            : "Voice mic unavailable in this browser — please type below."}
        </span>
      )}
    </div>
  );
}
