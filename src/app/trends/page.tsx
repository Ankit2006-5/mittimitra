"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CalendarClock, Sparkles } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FieldSelector } from "@/components/FieldSelector";
import { SpeakButton } from "@/components/VoiceControls";
import { ExplainButton } from "@/components/ExplainModal";
import { useFieldData } from "@/lib/useFieldData";

const NutrientTrendChart = dynamic(
  () => import("@/components/NutrientCharts").then((m) => m.NutrientTrendChart),
  { ssr: false, loading: () => <div className="h-60 animate-pulse rounded-2xl bg-slate-200" /> }
);

export default function TrendsPage() {
  const { user, language, dict } = useApp();
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const { data, loading } = useFieldData(days);

  if (!user) {
    return (
      <div className="rounded-3xl bg-white p-6 text-center shadow">
        <Link href="/" className="inline-flex min-h-[56px] items-center rounded-2xl bg-emerald-700 px-6 font-black text-white">
          {dict.nav.home}
        </Link>
      </div>
    );
  }

  if (loading || !data) {
    return <div className="py-14 text-center text-xl font-bold">{dict.common.loading}</div>;
  }

  const { readings, thresholds, forecasts, latest } = data;

  const buildSeries = (key: "nitrogen" | "phosphorus" | "potassium", nutrientCode: "N" | "P" | "K") => {
    const hist = readings.map((r) => ({
      date: new Date(r.recordedAt).toISOString().slice(5, 10),
      value: r[key],
      forecast: null as number | null,
    }));
    const f = forecasts.find((x) => x.nutrient === nutrientCode);
    if (f && hist.length > 0) {
      hist[hist.length - 1].forecast = hist[hist.length - 1].value;
      for (const pt of f.points) {
        hist.push({
          date: pt.dateLabel,
          value: null as unknown as number,
          forecast: pt.predicted,
        });
      }
    }
    return hist;
  };

  const nForecast = forecasts.find((f) => f.nutrient === "N");
  const pForecast = forecasts.find((f) => f.nutrient === "P");
  const kForecast = forecasts.find((f) => f.nutrient === "K");

  const charts = [
    {
      code: "N" as const,
      title: dict.dashboard.nitrogen,
      value: latest.nitrogen,
      status: data.recommendation.statuses.N,
      lowMax: thresholds.nutrients.N.lowMax,
      mediumMax: thresholds.nutrients.N.mediumMax,
      maxY: 600,
      color: "#15803d",
      checkLabel: language === "hi" ? thresholds.nutrients.N.checkLabelHi : thresholds.nutrients.N.checkLabelEn,
      caption:
        language === "hi"
          ? `${nForecast?.messageHi || ""} (नाइट्रोजन रोज़ बदलता है — किस्तों में डालें।)`
          : `${nForecast?.messageEn || ""} (Nitrogen changes daily — apply in smaller split doses.)`,
      points: buildSeries("nitrogen", "N"),
      confidence: nForecast?.confidencePct ?? 70,
    },
    {
      code: "P" as const,
      title: dict.dashboard.phosphorus,
      value: latest.phosphorus,
      status: data.recommendation.statuses.P,
      lowMax: thresholds.nutrients.P.lowMax,
      mediumMax: thresholds.nutrients.P.mediumMax,
      maxY: 45,
      color: "#d97706",
      checkLabel: language === "hi" ? thresholds.nutrients.P.checkLabelHi : thresholds.nutrients.P.checkLabelEn,
      caption:
        language === "hi"
          ? `${pForecast?.messageHi || ""} (फॉस्फोरस बहुत स्थिर है — बार-बार न डालें।)`
          : `${pForecast?.messageEn || ""} (Phosphorus is very stable — avoid unnecessary repeat doses.)`,
      points: buildSeries("phosphorus", "P"),
      confidence: pForecast?.confidencePct ?? 85,
    },
    {
      code: "K" as const,
      title: dict.dashboard.potassium,
      value: latest.potassium,
      status: data.recommendation.statuses.K,
      lowMax: thresholds.nutrients.K.lowMax,
      mediumMax: thresholds.nutrients.K.mediumMax,
      maxY: 360,
      color: "#0284c7",
      checkLabel: language === "hi" ? thresholds.nutrients.K.checkLabelHi : thresholds.nutrients.K.checkLabelEn,
      caption:
        language === "hi"
          ? `${kForecast?.messageHi || ""} (पोटाश मध्यम बदलता है — हर 3-4 दिन में देखें।)`
          : `${kForecast?.messageEn || ""} (Potassium varies moderately — check every few days.)`,
      points: buildSeries("potassium", "K"),
      confidence: kForecast?.confidencePct ?? 78,
    },
  ];

  const speechSummary = charts.map((c) => `${c.title}: ${c.caption}`).join(" ");

  return (
    <div className="space-y-4">
      <FieldSelector />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-[#132018]">
        <div>
          <h1 className="text-2xl font-black">{dict.nav.history}</h1>
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
            {language === "hi"
              ? "लाल = कम | पीला = ठीक | हरा = अच्छा | बैंगनी डॉट = 7-दिन AI अनुमान"
              : "Red = Low | Yellow = OK | Green = Good | Dashed = 7-Day AI Forecast"}
          </p>
        </div>
        <SpeakButton text={speechSummary} />
      </div>

      {/* 7 / 30 / 90 Day Filter */}
      <div className="grid grid-cols-3 gap-2.5">
        {([7, 30, 90] as const).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDays(d)}
            className={`min-h-[56px] rounded-2xl border-2 text-lg font-black ${
              days === d
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-[#132018] dark:text-white"
            }`}
          >
            {d} {language === "hi" ? "दिन" : "Days"}
          </button>
        ))}
      </div>

      {/* Research Insight Banner */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {charts.map((c) => (
          <div
            key={c.code}
            className="flex items-center gap-3 rounded-2xl border-2 border-emerald-700/25 bg-emerald-50 p-3 dark:bg-emerald-950/40"
          >
            <CalendarClock className="h-7 w-7 shrink-0 text-emerald-700 dark:text-emerald-300" />
            <div>
              <div className="text-base font-black">{c.title}</div>
              <div className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                {c.checkLabel}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="space-y-4">
        {charts.map((c) => (
          <section
            key={c.code}
            className="rounded-3xl border-2 border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#132018]"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-black">{c.title}</h2>
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                  <Sparkles className="h-4 w-4" />
                  {language === "hi"
                    ? `AI अनुमान भरोसा: ${c.confidence}%`
                    : `AI Forecast Confidence: ${c.confidence}%`}
                </span>
              </div>
              <ExplainButton topic={c.code} value={c.value} status={c.status} />
            </div>

            <NutrientTrendChart
              data={c.points}
              lowMax={c.lowMax}
              mediumMax={c.mediumMax}
              maxY={c.maxY}
              strokeColor={c.color}
              unit="kg/ha"
            />

            <p className="mt-2 rounded-2xl bg-slate-100 p-3 text-base font-bold text-slate-900 dark:bg-slate-900 dark:text-slate-100">
              {c.caption}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
