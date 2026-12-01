"use client";

import React, { useState } from "react";
import { HelpCircle, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { SpeakButton } from "./VoiceControls";

export function ExplainButton({
  topic,
  value,
  status,
}: {
  topic: "N" | "P" | "K" | "moisture" | "temperature" | "ph";
  value: number;
  status: string;
}) {
  const { language, dict } = useApp();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const handleOpen = async () => {
    setOpen(true);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, value, status, language }),
      });
      const data = await res.json();
      setText(data.explanation || "");
    } catch {
      setText(
        language === "hi"
          ? "यह मान आपकी मिट्टी की सेहत बताता है। सही संतुलन से फसल अच्छी बढ़ती है।"
          : "This reading shows your soil health. Keeping it balanced helps crop growth."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-current/30 bg-white/80 px-2.5 py-1 text-sm font-extrabold text-slate-900 hover:bg-white"
      >
        <HelpCircle className="h-4 w-4" />
        <span>{dict.common.explainThis}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 text-slate-900 shadow-2xl dark:bg-[#132018] dark:text-white">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black">{dict.common.explainThis}</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={dict.common.close}
                className="min-h-[48px] min-w-[48px] rounded-xl p-2"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <p className="text-lg font-medium leading-relaxed">
              {loading ? dict.common.loading : text}
            </p>
            <div className="flex items-center justify-between gap-3">
              {!loading && text && <SpeakButton text={text} />}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[56px] rounded-2xl border-2 border-slate-400 px-5 font-bold"
              >
                {dict.common.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
