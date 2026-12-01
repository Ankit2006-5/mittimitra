"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Languages, Moon, Sun, WifiOff, RefreshCw } from "lucide-react";
import { getLanguageInfo } from "@/i18n";
import { useApp } from "./AppProvider";
import { LanguagePickerModal } from "./LanguagePickerModal";

export function TopBar() {
  const { language, dict, theme, toggleTheme, isOnline, pendingSyncCount } =
    useApp();
  const [langModalOpen, setLangModalOpen] = useState(false);
  const currentLang = getLanguageInfo(language);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-emerald-900/15 bg-white/90 shadow-sm backdrop-blur-md dark:border-emerald-800/60 dark:bg-[#0d1911]/90">
      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 bg-amber-500 px-3 py-2 text-center text-base font-extrabold text-slate-950"
        >
          <WifiOff className="h-5 w-5 shrink-0" />
          <span>{dict.common.offlineBadge}</span>
        </div>
      )}
      {isOnline && pendingSyncCount > 0 && (
        <div className="flex items-center justify-center gap-2 bg-sky-600 px-3 py-1.5 text-sm font-bold text-white">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>
            {dict.common.pendingSync} ({pendingSyncCount})
          </span>
        </div>
      )}

      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-2.5 py-2">
        <Link
          href="/"
          className="flex min-h-[56px] min-w-0 items-center gap-2.5 rounded-2xl px-1 font-extrabold text-emerald-950 dark:text-emerald-200"
        >
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-green-800 text-white shadow-md shadow-emerald-900/20">
            <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" aria-hidden="true">
              <path d="M5 24c4-3 8-4 11-4s7 1 11 4v3H5v-3z" fill="#fbbf24" />
              <path d="M16 20V10" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M16 14c-5 0-7-4-7-7 4 0 7 2 7 7z" fill="#bbf7d0" />
              <path d="M16 11c5 0 7-4 7-7-4 0-7 2-7 7z" fill="#86efac" />
            </svg>
            <span
              title={isOnline ? "Online" : "Offline"}
              className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
                isOnline ? "bg-lime-400" : "bg-amber-400"
              }`}
            />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-lg font-black tracking-tight sm:text-xl">
              {dict.appName}
            </div>
            <div className="hidden text-xs font-bold text-emerald-700 dark:text-emerald-400 sm:block">
              {dict.appTagline}
            </div>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLangModalOpen(true)}
            aria-label="Choose Language (22 Indian Languages + English)"
            className="inline-flex min-h-[56px] max-w-[140px] items-center gap-1.5 rounded-2xl border-2 border-emerald-700/80 bg-emerald-50 px-3 py-2 text-sm font-extrabold text-emerald-950 shadow-sm transition hover:bg-emerald-100 active:scale-95 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100 sm:max-w-[190px] sm:px-4 sm:text-base"
          >
            <Languages className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
            <span className="truncate">{currentLang.label}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "light" ? dict.common.darkMode : dict.common.lightMode}
            className="inline-flex min-h-[56px] min-w-[56px] shrink-0 items-center justify-center rounded-2xl border-2 border-stone-300 bg-stone-100 text-slate-900 shadow-sm transition hover:bg-stone-200 active:scale-95 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-amber-300"
          >
            {theme === "light" ? <Moon className="h-6 w-6" /> : <Sun className="h-6 w-6" />}
          </button>
        </div>
      </div>
      <LanguagePickerModal open={langModalOpen} onClose={() => setLangModalOpen(false)} />
    </header>
  );
}
