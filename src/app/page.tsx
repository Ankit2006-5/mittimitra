"use client";

import React from "react";
import Link from "next/link";
import {
  Bell,
  CloudSun,
  FileText,
  Leaf,
  LogOut,
  MapPin,
  MessageCircle,
  PlusCircle,
  ShieldCheck,
  Sprout,
  TrendingUp,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { AuthScreen, OnboardingWizard } from "@/components/AuthOnboarding";
import { SpeakButton } from "@/components/VoiceControls";

export default function HomePage() {
  const { user, loading, language, dict, activeFieldId, refreshUser } = useApp();

  if (loading) {
    return (
      <div className="py-16 text-center text-xl font-bold text-emerald-800 dark:text-emerald-300">
        {dict.common.loading}
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (!user.onboarded || user.fields.length === 0) {
    return <OnboardingWizard />;
  }

  const activeField = user.fields.find((f) => f.id === activeFieldId) ?? user.fields[0];
  const homeSpeech =
    language === "hi"
      ? `नमस्ते ${user.name}। आपका खेत ${activeField.name} तैयार है। नीचे दिए 6 बड़े बटन दबाएं: मेरी मिट्टी, क्या डालें, AI से पूछें, मौसम, इतिहास, या रिपोर्ट।`
      : `Hello ${user.name}. Your field ${activeField.name} is ready. Tap any of the 6 big buttons: My Soil, What to Apply, Ask AI, Weather, History, or Reports.`;

  const primaryTiles = [
    {
      href: "/soil",
      title: dict.nav.mySoil,
      sub: language === "hi" ? "N, P, K और मिट्टी स्कोर" : "NPK & Soil Score",
      icon: Sprout,
      color:
        "bg-gradient-to-br from-emerald-600 to-green-800 text-white border-emerald-950 shadow-emerald-900/20",
      badgeBg: "bg-white/20",
    },
    {
      href: "/recommend",
      title: dict.nav.whatToApply,
      sub: language === "hi" ? "यूरिया, DAP मात्रा व बचत" : "Exact Urea, DAP & Savings",
      icon: Leaf,
      color:
        "bg-gradient-to-br from-lime-400 to-emerald-500 text-slate-950 border-lime-800 shadow-lime-900/15",
      badgeBg: "bg-black/10",
    },
    {
      href: "/ask",
      title: dict.nav.askAi,
      sub: language === "hi" ? "बोलकर सवाल + पत्ती जांच" : "Voice Chat + Leaf Check",
      icon: MessageCircle,
      color:
        "bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 border-amber-800 shadow-amber-900/20",
      badgeBg: "bg-black/10",
    },
    {
      href: "/weather",
      title: dict.nav.weather,
      sub: language === "hi" ? "5 दिन बारिश और खाद सलाह" : "5-Day Rain & Alerts",
      icon: CloudSun,
      color:
        "bg-gradient-to-br from-sky-500 to-blue-700 text-white border-sky-950 shadow-sky-900/20",
      badgeBg: "bg-white/20",
    },
    {
      href: "/trends",
      title: dict.nav.history,
      sub: language === "hi" ? "7 / 30 / 90 दिन का ग्राफ" : "7 / 30 / 90 Day Graphs",
      icon: TrendingUp,
      color:
        "bg-gradient-to-br from-teal-600 to-cyan-800 text-white border-teal-950 shadow-teal-900/20",
      badgeBg: "bg-white/20",
    },
    {
      href: "/reports",
      title: dict.nav.reports,
      sub: language === "hi" ? "PDF रिपोर्ट व WhatsApp" : "PDF Report & Share",
      icon: FileText,
      color:
        "bg-gradient-to-br from-indigo-600 to-violet-800 text-white border-indigo-950 shadow-indigo-900/20",
      badgeBg: "bg-white/20",
    },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/otp", { method: "DELETE" });
    await refreshUser();
  };

  return (
    <div className="space-y-5">
      {/* Rich Farmer Hero Card */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-800 via-green-800 to-teal-900 p-5 text-white shadow-xl shadow-emerald-950/20">
        <svg
          viewBox="0 0 400 100"
          className="pointer-events-none absolute bottom-0 right-0 h-24 w-full opacity-20"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 80 Q110 40 220 72 T400 58 L400 100 L0 100 Z" fill="#bbf7d0" />
        </svg>

        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold backdrop-blur-sm">
              <span>{activeField.crop.icon}</span>
              <span>
                {language === "hi" ? activeField.crop.nameHi : activeField.crop.nameEn} •{" "}
                {activeField.areaAcres} {dict.common.acre}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              {user.name}
            </h1>
            <p className="mt-0.5 flex items-center gap-1 text-sm font-bold text-emerald-100">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>
                {activeField.name} • {user.district}
              </span>
            </p>
          </div>
          <SpeakButton
            text={homeSpeech}
            className="border-white/40 bg-white !text-emerald-900 shadow-lg"
          />
        </div>
      </section>

      {/* 6 Large Farmer-Friendly Bento Tiles */}
      <section aria-label="Main Menu" className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
        {primaryTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <Link
              key={tile.href}
              href={tile.href}
              className={`group relative flex min-h-[154px] flex-col justify-between overflow-hidden rounded-3xl border-b-4 p-4 shadow-lg transition hover:brightness-105 active:translate-y-0.5 ${tile.color}`}
            >
              <Icon
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 -right-3 h-24 w-24 opacity-15 transition group-hover:scale-110"
              />
              <div
                className={`relative flex h-12 w-12 items-center justify-center rounded-2xl shadow-inner ${tile.badgeBg}`}
              >
                <Icon className="h-7 w-7" />
              </div>
              <div className="relative mt-3">
                <div className="text-xl font-black leading-snug">{tile.title}</div>
                <div className="mt-0.5 text-sm font-bold opacity-90">{tile.sub}</div>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Quick Utility Links */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/input"
          className="surface-card flex min-h-[58px] items-center justify-center gap-2 rounded-2xl px-3 font-extrabold text-emerald-900 transition hover:bg-emerald-50 dark:text-emerald-200"
        >
          <PlusCircle className="h-5 w-5 text-emerald-700" />
          <span>{dict.nav.input}</span>
        </Link>
        <Link
          href="/weather#alerts"
          className="surface-card flex min-h-[58px] items-center justify-center gap-2 rounded-2xl px-3 font-extrabold text-amber-900 transition hover:bg-amber-50 dark:text-amber-200"
        >
          <Bell className="h-5 w-5 text-amber-600" />
          <span>{dict.nav.alerts}</span>
        </Link>
        <Link
          href="/admin"
          className="surface-card flex min-h-[58px] items-center justify-center gap-2 rounded-2xl px-3 font-extrabold text-slate-800 transition hover:bg-stone-100 dark:text-slate-200"
        >
          <ShieldCheck className="h-5 w-5 text-slate-600" />
          <span>{dict.nav.admin}</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[58px] items-center justify-center gap-2 rounded-2xl border-2 border-red-300 bg-red-50 px-3 font-extrabold text-red-900 shadow-sm transition hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
        >
          <LogOut className="h-5 w-5" />
          <span>{dict.auth.logout}</span>
        </button>
      </section>
    </div>
  );
}
