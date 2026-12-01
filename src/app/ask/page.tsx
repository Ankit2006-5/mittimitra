"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Camera, Send, Sparkles, Sprout } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FieldSelector } from "@/components/FieldSelector";
import { MicButton, SpeakButton } from "@/components/VoiceControls";
import { useFieldData } from "@/lib/useFieldData";

interface ChatMsg {
  role: "user" | "bot";
  text: string;
  disclaimer?: string;
}

interface CropSuggestion {
  id: string;
  name: string;
  icon: string;
  season: string;
  matchPct: number;
  reason: string;
}

export default function AskAiPage() {
  const { user, language, dict } = useApp();
  const { data, fieldId } = useFieldData(7);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [asking, setAsking] = useState(false);

  const [suggestedCrops, setSuggestedCrops] = useState<CropSuggestion[]>([]);
  const [leafDiagnosis, setLeafDiagnosis] = useState("");
  const [leafBusy, setLeafBusy] = useState(false);

  useEffect(() => {
    if (!data?.latest) return;
    fetch("/api/ai/crops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nitrogen: data.latest.nitrogen,
        phosphorus: data.latest.phosphorus,
        potassium: data.latest.potassium,
        ph: data.latest.ph,
        moisture: data.latest.moisture,
        temperature: data.latest.temperature,
        language,
      }),
    })
      .then((r) => r.json())
      .then((j) => setSuggestedCrops(j.crops || []))
      .catch(() => {});
  }, [data?.latest, language]);

  if (!user) {
    return (
      <div className="rounded-3xl bg-white p-6 text-center shadow">
        <Link href="/" className="inline-flex min-h-[56px] items-center rounded-2xl bg-emerald-700 px-6 font-black text-white">
          {dict.nav.home}
        </Link>
      </div>
    );
  }

  const submitQuestion = async (textToAsk: string) => {
    const q = textToAsk.trim();
    if (!q || !fieldId) return;
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setQuestion("");
    setAsking(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, language, fieldId }),
      });
      const json = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: json.answer || json.error || "Please try again.",
          disclaimer: json.disclaimer,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text:
            language === "hi"
              ? "इंटरनेट धीमा है। कृपया 'क्या डालें' स्क्रीन में पक्की सलाह देखें।"
              : "Network slow. Please check 'What to Apply' for exact offline recommendations.",
        },
      ]);
    } finally {
      setAsking(false);
    }
  };

  const handleLeafUpload = async (file?: File, symptomHint?: string) => {
    setLeafBusy(true);
    try {
      let imageBase64 = "";
      let mimeType = "image/jpeg";
      if (file) {
        mimeType = file.type || "image/jpeg";
        imageBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }
      const res = await fetch("/api/ai/diagnose-leaf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mimeType, symptomHint, fieldId, language }),
      });
      const json = await res.json();
      setLeafDiagnosis(json.diagnosis || "");
    } finally {
      setLeafBusy(false);
    }
  };

  const quickChips =
    language === "hi"
      ? [
          "आज खेत में कितना यूरिया डालूं?",
          "क्या आज खाद डालना ठीक रहेगा?",
          "मेरी मिट्टी में कौन-सी कमी है?",
        ]
      : [
          "How much Urea should I apply today?",
          "Is today good weather to apply fertilizer?",
          "What nutrient is low in my soil?",
        ];

  return (
    <div className="space-y-5">
      <FieldSelector />

      {/* Kisan Sahayak Chat */}
      <section className="space-y-4 rounded-3xl border-2 border-amber-500 bg-white p-5 shadow-sm dark:bg-[#132018]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-black">{dict.ai.title}</h1>
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
              {dict.ai.micHint}
            </p>
          </div>
          <MicButton
            onResult={(spoken) => {
              setQuestion(spoken);
              submitQuestion(spoken);
            }}
          />
        </div>

        {/* Quick Questions */}
        <div className="flex flex-wrap gap-2">
          {quickChips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => submitQuestion(chip)}
              className="min-h-[48px] rounded-2xl border-2 border-emerald-700/40 bg-emerald-50 px-3.5 py-2 text-left text-sm font-extrabold text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Chat History */}
        {messages.length > 0 && (
          <div className="space-y-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-900">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-2xl p-3.5 ${
                  m.role === "user"
                    ? "ml-6 bg-emerald-700 text-white"
                    : "mr-4 border-2 border-amber-400 bg-white text-slate-900 dark:bg-[#132018] dark:text-white"
                }`}
              >
                <p className="whitespace-pre-line text-base font-bold leading-relaxed">{m.text}</p>
                {m.role === "bot" && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <SpeakButton text={m.text} compact />
                    {m.disclaimer && (
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        {m.disclaimer}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Input Row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(question);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={dict.ai.inputPlaceholder}
            className="min-h-[56px] flex-1 rounded-2xl border-2 border-slate-400 bg-white px-4 text-lg font-bold dark:bg-slate-900"
          />
          <button
            type="submit"
            disabled={asking || !question.trim()}
            aria-label={dict.ai.send}
            className="inline-flex min-h-[56px] min-w-[72px] items-center justify-center gap-1 rounded-2xl bg-emerald-700 px-4 font-black text-white disabled:opacity-50"
          >
            <Send className="h-5 w-5" />
            <span>{dict.ai.send}</span>
          </button>
        </form>

        <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
          {dict.ai.disclaimer}
        </p>
      </section>

      {/* Leaf Deficiency Photo Diagnosis */}
      <section className="space-y-3 rounded-3xl border-2 border-emerald-700/30 bg-white p-5 dark:bg-[#132018]">
        <h2 className="flex items-center gap-2 text-xl font-black">
          <Camera className="h-6 w-6 text-emerald-700" />
          <span>{dict.ai.leafDiagTitle}</span>
        </h2>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => handleLeafUpload(undefined, "yellow")}
            className="min-h-[56px] rounded-2xl border-2 border-amber-500 bg-amber-50 px-3 text-sm font-black text-amber-950"
          >
            🟡 {language === "hi" ? "निचली पत्तियां पीली" : "Yellow lower leaves"}
          </button>
          <button
            type="button"
            onClick={() => handleLeafUpload(undefined, "purple")}
            className="min-h-[56px] rounded-2xl border-2 border-purple-500 bg-purple-50 px-3 text-sm font-black text-purple-950"
          >
            🟣 {language === "hi" ? "पत्तियों पर बैंगनी रंग" : "Purplish leaf tint"}
          </button>
          <button
            type="button"
            onClick={() => handleLeafUpload(undefined, "brown")}
            className="min-h-[56px] rounded-2xl border-2 border-orange-500 bg-orange-50 px-3 text-sm font-black text-orange-950"
          >
            🟤 {language === "hi" ? "पत्ती के किनारे सूखे/भूरे" : "Brown leaf edges"}
          </button>
        </div>

        <label className="flex min-h-[72px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-700 bg-emerald-50 p-4 font-extrabold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <Camera className="h-6 w-6" />
          <span>{leafBusy ? dict.common.loading : dict.ai.uploadLeaf}</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleLeafUpload(file);
            }}
          />
        </label>

        {leafDiagnosis && (
          <div className="space-y-2 rounded-2xl bg-slate-100 p-4 dark:bg-slate-900">
            <p className="whitespace-pre-line text-base font-bold">{leafDiagnosis}</p>
            <SpeakButton text={leafDiagnosis} compact />
          </div>
        )}
      </section>

      {/* Top 3 Recommended Crops */}
      <section className="space-y-3 rounded-3xl border-2 border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#132018]">
        <h2 className="flex items-center gap-2 text-xl font-black">
          <Sparkles className="h-6 w-6 text-emerald-700" />
          <span>{dict.ai.cropSuggestTitle}</span>
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {suggestedCrops.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border-2 border-emerald-700/20 bg-emerald-50 p-4 dark:bg-emerald-950/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-3xl">{c.icon}</span>
                <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-sm font-black text-white">
                  {c.matchPct}%
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-lg font-black">
                <Sprout className="h-5 w-5 text-emerald-700" />
                <span>{c.name}</span>
              </div>
              <p className="mt-1 text-sm font-bold text-slate-700 dark:text-slate-300">{c.reason}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
