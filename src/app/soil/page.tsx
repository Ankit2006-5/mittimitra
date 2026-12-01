"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  CloudRain,
  Droplets,
  Flame,
  FlaskConical,
  Frown,
  Leaf,
  Meh,
  Play,
  Smile,
  Thermometer,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FieldSelector } from "@/components/FieldSelector";
import { SpeakButton } from "@/components/VoiceControls";
import { ExplainButton } from "@/components/ExplainModal";
import { useFieldData } from "@/lib/useFieldData";

function statusStyle(status: string) {
  if (status === "low" || status === "acidic" || status === "alkaline") {
    return {
      card: "border-red-600 bg-red-50 text-red-950 dark:border-red-500 dark:bg-red-950/60 dark:text-red-50",
      badge: "bg-red-600 text-white",
      Icon: XCircle,
    };
  }
  if (status === "medium") {
    return {
      card: "border-amber-500 bg-amber-50 text-amber-950 dark:border-amber-400 dark:bg-amber-950/50 dark:text-amber-50",
      badge: "bg-amber-500 text-slate-950",
      Icon: AlertTriangle,
    };
  }
  if (status === "excess") {
    return {
      card: "border-orange-600 bg-orange-50 text-orange-950 dark:border-orange-500 dark:bg-orange-950/60 dark:text-orange-50",
      badge: "bg-orange-600 text-white",
      Icon: AlertTriangle,
    };
  }
  return {
    card: "border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-50",
    badge: "bg-emerald-700 text-white",
    Icon: CheckCircle2,
  };
}

function DeltaArrow({ delta, unit }: { delta: number; unit: string }) {
  if (Math.abs(delta) < 0.05) {
    return (
      <span className="inline-flex items-center gap-1 text-sm font-bold opacity-80">
        <ArrowRight className="h-4 w-4" /> 0 {unit}
      </span>
    );
  }
  const up = delta > 0;
  return (
    <span className="inline-flex items-center gap-1 text-sm font-extrabold">
      {up ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
      {up ? `+${delta}` : delta} {unit}
    </span>
  );
}

export default function SoilDashboardPage() {
  const { user, language, dict } = useApp();
  const { data, loading, error, reload, fieldId } = useFieldData(30);
  const [simulating, setSimulating] = useState(false);

  if (!user) {
    return (
      <div className="rounded-3xl bg-white p-6 text-center shadow">
        <p className="text-lg font-bold">
          {language === "hi" ? "कृपया पहले होम पेज से लॉगिन करें।" : "Please sign in from Home first."}
        </p>
        <Link href="/" className="mt-4 inline-flex min-h-[56px] items-center rounded-2xl bg-emerald-700 px-6 font-black text-white">
          {dict.nav.home}
        </Link>
      </div>
    );
  }

  if (loading) {
    return <div className="py-14 text-center text-xl font-bold">{dict.common.loading}</div>;
  }

  if (error || !data) {
    return (
      <div className="rounded-3xl border-2 border-red-400 bg-red-50 p-6 text-center font-bold text-red-900">
        {error || "No data"}
      </div>
    );
  }

  const { latest, deltas, recommendation, anomaly, todayAdvice, thresholds } = data;
  const score = recommendation.healthScore;
  const ScoreFace = score >= 75 ? Smile : score >= 50 ? Meh : Frown;
  const scoreRingColor = score >= 75 ? "#4ade80" : score >= 50 ? "#fbbf24" : "#f87171";
  const scoreBg =
    score >= 75
      ? "from-emerald-700 to-green-900 text-white"
      : score >= 50
        ? "from-amber-500 to-orange-600 text-slate-950"
        : "from-red-600 to-rose-800 text-white";
  const arcDash = Math.round((score / 100) * 157);

  const statusLabel = (s: string) =>
    (dict.status as Record<string, string>)[s] || s.toUpperCase();

  const handleSimulate = async (action: "simulate_day" | "simulate_rain") => {
    if (!fieldId) return;
    setSimulating(true);
    try {
      await fetch(`/api/fields/${fieldId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      await reload();
    } finally {
      setSimulating(false);
    }
  };

  const nutrientCards = [
    {
      key: "N" as const,
      title: dict.dashboard.nitrogen,
      value: latest.nitrogen,
      unit: "kg/ha",
      delta: deltas.N,
      status: recommendation.statuses.N,
      cadence: dict.dashboard.checkDaily,
      icon: Leaf,
    },
    {
      key: "P" as const,
      title: dict.dashboard.phosphorus,
      value: latest.phosphorus,
      unit: "kg/ha",
      delta: deltas.P,
      status: recommendation.statuses.P,
      cadence: dict.dashboard.checkWeekly,
      icon: Flame,
    },
    {
      key: "K" as const,
      title: dict.dashboard.potassium,
      value: latest.potassium,
      unit: "kg/ha",
      delta: deltas.K,
      status: recommendation.statuses.K,
      cadence: dict.dashboard.checkEveryFewDays,
      icon: FlaskConical,
    },
    {
      key: "moisture" as const,
      title: dict.dashboard.moisture,
      value: latest.moisture,
      unit: "%",
      delta: deltas.moisture,
      status: recommendation.statuses.moisture,
      cadence: language === "hi" ? "सिंचाई जांच" : "Irrigation check",
      icon: Droplets,
    },
    {
      key: "temperature" as const,
      title: dict.dashboard.temperature,
      value: latest.temperature,
      unit: "°C",
      delta: deltas.temperature,
      status: recommendation.statuses.temperature,
      cadence: language === "hi" ? "मिट्टी तापमान" : "Root zone temp",
      icon: Thermometer,
    },
    {
      key: "ph" as const,
      title: dict.dashboard.ph,
      value: latest.ph,
      unit: "pH",
      delta: deltas.ph,
      status: recommendation.statuses.pH,
      cadence: language === "hi" ? "6.0 - 7.5 उत्तम" : "6.0 - 7.5 optimal",
      icon: FlaskConical,
    },
  ];

  const adviceText = language === "hi" ? todayAdvice.hi : todayAdvice.en;

  return (
    <div className="space-y-4">
      <FieldSelector />

      {/* Soil Health Score Arc Gauge + Daily Advice Card */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div
          className={`flex flex-col items-center justify-center rounded-3xl bg-gradient-to-br p-5 text-center shadow-lg ${scoreBg}`}
        >
          <div className="relative flex h-24 w-40 items-end justify-center">
            <svg viewBox="0 0 120 70" className="h-full w-full" aria-hidden="true">
              <path
                d="M10 60 A50 50 0 0 1 110 60"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.22"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M10 60 A50 50 0 0 1 110 60"
                fill="none"
                stroke={scoreRingColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={`${arcDash} 157`}
              />
            </svg>
            <div className="absolute bottom-0 flex flex-col items-center">
              <ScoreFace className="h-9 w-9" />
            </div>
          </div>
          <div className="mt-1 text-4xl font-black tracking-tight">{score}/100</div>
          <div className="text-sm font-extrabold opacity-90">{dict.dashboard.soilHealthScore}</div>
        </div>

        <div className="surface-card flex flex-col justify-between gap-3 rounded-3xl p-5 sm:col-span-2">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-black uppercase tracking-wide text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
              ☀️ {dict.dashboard.todayAdvice}
            </div>
            <p className="mt-2.5 text-lg font-bold leading-snug">{adviceText}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <SpeakButton text={adviceText} />
            <Link
              href="/recommend"
              className="inline-flex min-h-[56px] items-center rounded-2xl border-b-4 border-amber-700 bg-gradient-to-r from-amber-400 to-amber-500 px-5 text-lg font-black text-slate-950 shadow transition active:translate-y-0.5"
            >
              {dict.nav.whatToApply} →
            </Link>
          </div>
        </div>
      </section>

      {/* Sensor Anomaly Warning */}
      {anomaly.hasAnomaly && (
        <div
          role="alert"
          className="rounded-3xl border-2 border-red-600 bg-red-100 p-4 text-red-950 shadow-sm"
        >
          <div className="flex items-center gap-2 text-xl font-black">
            <AlertTriangle className="h-7 w-7 shrink-0 text-red-700" />
            <span>{dict.dashboard.anomalyTitle}</span>
          </div>
          <ul className="mt-2 list-disc pl-6 text-base font-bold">
            {(language === "hi" ? anomaly.reasonsHi : anomaly.reasonsEn).map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 6 Traffic-Light Pictorial Nutrient Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {nutrientCards.map((card) => {
          const st = statusStyle(card.status);
          const StatusIcon = st.Icon;
          const TopicIcon = card.icon;
          const maxScale =
            card.key === "N"
              ? thresholds.nutrients.N.excessMin
              : card.key === "P"
                ? thresholds.nutrients.P.excessMin
                : card.key === "K"
                  ? thresholds.nutrients.K.excessMin
                  : card.key === "moisture"
                    ? 100
                    : card.key === "temperature"
                      ? 45
                      : 9;
          const barPct = Math.max(8, Math.min(100, Math.round((card.value / maxScale) * 100)));

          return (
            <div
              key={card.key}
              className={`flex flex-col justify-between rounded-3xl border-2 p-4 shadow-md transition ${st.card}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/90 text-slate-900 shadow-sm">
                    <TopicIcon className="h-7 w-7" />
                  </span>
                  <div>
                    <h2 className="text-lg font-black">{card.title}</h2>
                    <p className="text-sm font-bold opacity-80">{card.cadence}</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-black shadow-sm ${st.badge}`}
                >
                  <StatusIcon className="h-4 w-4" />
                  {statusLabel(card.status)}
                </span>
              </div>

              {/* Visual level meter bar */}
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
                <div
                  className="h-full rounded-full bg-current opacity-75 transition-all"
                  style={{ width: `${barPct}%` }}
                />
              </div>

              <div className="mt-3 flex items-end justify-between gap-2">
                <div>
                  <div className="text-3xl font-black">
                    {card.value}{" "}
                    <span className="text-base font-bold opacity-80">{card.unit}</span>
                  </div>
                  <DeltaArrow delta={card.delta} unit={card.unit} />
                </div>
                <ExplainButton topic={card.key} value={card.value} status={card.status} />
              </div>
            </div>
          );
        })}
      </section>

      {/* Demo Sensor Simulator Controls */}
      <section className="rounded-3xl border-2 border-dashed border-emerald-700/50 bg-white p-4 dark:bg-[#132018]">
        <div className="text-sm font-extrabold text-slate-600 dark:text-slate-300">
          {language === "hi"
            ? "डेमो सेंसर सिम्युलेटर (N तेज़ी से घटता है, P स्थिर रहता है):"
            : "Live Sensor Simulator (shows N changing fast vs P staying stable):"}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={simulating}
            onClick={() => handleSimulate("simulate_day")}
            className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 font-black text-white disabled:opacity-50"
          >
            <Play className="h-5 w-5" />
            <span>{dict.dashboard.simulateDay}</span>
          </button>
          <button
            type="button"
            disabled={simulating}
            onClick={() => handleSimulate("simulate_rain")}
            className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl bg-sky-600 px-4 font-black text-white disabled:opacity-50"
          >
            <CloudRain className="h-5 w-5" />
            <span>{dict.dashboard.simulateRain}</span>
          </button>
          <Link
            href="/input"
            className="inline-flex min-h-[56px] flex-1 items-center justify-center rounded-2xl border-2 border-slate-400 px-4 font-extrabold"
          >
            {dict.nav.input}
          </Link>
        </div>
      </section>
    </div>
  );
}
