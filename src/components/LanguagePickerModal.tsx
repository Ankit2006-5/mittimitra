"use client";

import React, { useState } from "react";
import { Check, Globe, Search, X } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "@/i18n";
import { useApp } from "./AppProvider";

export function LanguagePickerModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { language, setLanguage, dict } = useApp();
  const [query, setQuery] = useState("");

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filtered = SUPPORTED_LANGUAGES.filter(
    (l) =>
      !q ||
      l.label.toLowerCase().includes(q) ||
      l.englishName.toLowerCase().includes(q) ||
      l.code.toLowerCase().includes(q)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose Indian Language"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-2 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-3xl bg-white p-5 text-slate-900 shadow-2xl dark:bg-[#102016] dark:text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-6 w-6 text-emerald-700 dark:text-emerald-300" />
            <div>
              <h2 className="text-xl font-black">
                {language === "en"
                  ? "Choose Language (22 Indian + English)"
                  : "भाषा चुनें (भारत की 22 भाषाएं + English)"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.common.close}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-2xl bg-stone-100 dark:bg-slate-800"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Search box */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3.5 top-4 h-5 w-5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              language === "en"
                ? "Search Hindi, Punjabi, Tamil, Marathi..."
                : "खोजें: हिन्दी, ਪੰਜਾਬੀ, தமிழ், বাংলা..."
            }
            className="min-h-[52px] w-full rounded-2xl border-2 border-stone-300 bg-stone-50 pl-11 pr-4 text-base font-bold dark:border-emerald-800 dark:bg-slate-900"
          />
        </div>

        {/* 22+1 Language Grid */}
        <div className="mt-3 grid grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
          {filtered.map((item) => {
            const active = language === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={async () => {
                  await setLanguage(item.code);
                  onClose();
                }}
                className={`flex min-h-[64px] items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2 text-left transition active:scale-95 ${
                  active
                    ? "border-emerald-700 bg-emerald-700 text-white shadow-md"
                    : "border-stone-200 bg-stone-50 text-slate-900 hover:bg-emerald-50 dark:border-emerald-900 dark:bg-[#172b1e] dark:text-white"
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-base font-black">{item.label}</div>
                  <div
                    className={`truncate text-xs font-bold ${
                      active ? "text-emerald-100" : "text-slate-500 dark:text-slate-300"
                    }`}
                  >
                    {item.englishName}
                  </div>
                </div>
                {active && <Check className="h-5 w-5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
