"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, IndianRupee, Sprout, ThumbsDown, ThumbsUp, TrendingUp } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FieldSelector } from "@/components/FieldSelector";
import { SpeakButton } from "@/components/VoiceControls";
import { useFieldData } from "@/lib/useFieldData";

export default function RecommendPage() {
  const { user, language, dict } = useApp();
  const { data, loading, reload, fieldId } = useFieldData(7);

  const [usualUrea, setUsualUrea] = useState<number | null>(null);
  const [usualDap, setUsualDap] = useState<number | null>(null);
  const [usualMop, setUsualMop] = useState<number | null>(null);
  const [savingStage, setSavingStage] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState<string>("");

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

  const { field, recommendation, weather } = data;
  const currentUrea = usualUrea ?? field.usualUreaKgAcre;
  const currentDap = usualDap ?? field.usualDapKgAcre;
  const currentMop = usualMop ?? field.usualMopKgAcre;

  const updateFieldSettings = async (patch: Record<string, unknown>) => {
    setSavingStage(true);
    try {
      await fetch(`/api/fields/${fieldId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      await reload();
    } finally {
      setSavingStage(false);
    }
  };

  const sendFeedback = async (rating: 1 | -1, workedLater?: boolean) => {
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, workedLater }),
    });
    setFeedbackSent(
      language === "hi" ? "धन्यवाद! आपकी राय सेव हो गई।" : "Thank you! Feedback saved."
    );
  };

  const summarySpeech =
    language === "hi"
      ? `${recommendation.summaryHi} ${weather.shouldDelayFertilizer ? weather.advisoryHi : ""} कुल बचत लगभग ${recommendation.economics.moneySavedInr} रुपये।`
      : `${recommendation.summaryEn} ${weather.shouldDelayFertilizer ? weather.advisoryEn : ""} Estimated savings ${recommendation.economics.moneySavedInr} rupees.`;

  const maxCostBar = Math.max(
    recommendation.economics.usualCostInr,
    recommendation.economics.recommendedCostInr,
    100
  );

  return (
    <div className="space-y-4">
      <FieldSelector />

      {/* Summary + Voice */}
      <section className="rounded-3xl border-2 border-emerald-700 bg-emerald-700 p-5 text-white shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black">{dict.recommend.title}</h1>
            <p className="mt-2 text-lg font-bold leading-snug">
              {language === "hi" ? recommendation.summaryHi : recommendation.summaryEn}
            </p>
          </div>
          <SpeakButton text={summarySpeech} className="border-white bg-white !text-emerald-900" />
        </div>
      </section>

      {/* Rain delay weather alert */}
      {weather.shouldDelayFertilizer && (
        <div role="alert" className="flex items-start gap-3 rounded-3xl border-2 border-amber-600 bg-amber-100 p-4 text-amber-950">
          <AlertTriangle className="h-7 w-7 shrink-0 text-amber-700" />
          <p className="text-base font-extrabold">
            {language === "hi" ? weather.advisoryHi : weather.advisoryEn}
          </p>
        </div>
      )}

      {/* Over-application / Soil Warnings */}
      {(language === "hi" ? recommendation.warningsHi : recommendation.warningsEn).map((w, i) => (
        <div key={i} className="flex items-start gap-3 rounded-2xl border-2 border-orange-500 bg-orange-50 p-4 font-bold text-orange-950">
          <AlertTriangle className="h-6 w-6 shrink-0 text-orange-700" />
          <span>{w}</span>
        </div>
      ))}

      {/* Crop Stage Selector */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#132018]">
        <div className="mb-2 text-base font-black">{dict.recommend.cropStage}</div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {(["sowing", "vegetative", "flowering", "harvest"] as const).map((st) => (
            <button
              key={st}
              type="button"
              disabled={savingStage}
              onClick={() => updateFieldSettings({ cropStage: st })}
              className={`min-h-[56px] rounded-2xl border-2 px-3 font-extrabold ${
                field.cropStage === st
                  ? "border-emerald-700 bg-emerald-700 text-white"
                  : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900"
              }`}
            >
              {dict.recommend.stages[st]}
            </button>
          ))}
        </div>
      </section>

      {/* Exact Product Cards (Urea, DAP, MOP, SSP) */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          {
            name: dict.recommend.urea,
            perAcre: recommendation.perAcre.ureaKg,
            totalKg: recommendation.totalForField.ureaKg,
            bags: recommendation.totalForField.ureaBags,
            bagSize: "45 kg",
          },
          {
            name: dict.recommend.dap,
            perAcre: recommendation.perAcre.dapKg,
            totalKg: recommendation.totalForField.dapKg,
            bags: recommendation.totalForField.dapBags,
            bagSize: "50 kg",
          },
          {
            name: dict.recommend.mop,
            perAcre: recommendation.perAcre.mopKg,
            totalKg: recommendation.totalForField.mopKg,
            bags: recommendation.totalForField.mopBags,
            bagSize: "50 kg",
          },
          {
            name: `${dict.recommend.ssp} (${language === "hi" ? "DAP की जगह विकल्प" : "Alt. to DAP"})`,
            perAcre: recommendation.perAcre.sspKg,
            totalKg: recommendation.totalForField.sspKg,
            bags: recommendation.totalForField.sspBags,
            bagSize: "50 kg",
          },
        ].map((prod) => (
          <div
            key={prod.name}
            className="rounded-3xl border-2 border-emerald-700/25 bg-white p-4 shadow-sm dark:border-emerald-800 dark:bg-[#132018]"
          >
            <div className="text-lg font-black">{prod.name}</div>
            <div className="mt-2 text-3xl font-black text-emerald-700 dark:text-emerald-300">
              {prod.perAcre} {dict.common.kg}/{dict.common.acre}
            </div>
            <div className="mt-1 text-base font-bold text-slate-700 dark:text-slate-300">
              {language === "hi" ? "कुल खेत" : "Total"} ({field.areaAcres} {dict.common.acre}):{" "}
              <strong>{prod.totalKg} kg</strong> ({prod.bags} × {prod.bagSize} {dict.common.bags})
            </div>
          </div>
        ))}
      </section>

      {/* Split Doses */}
      {recommendation.splitSchedule.length > 0 && (
        <section className="rounded-3xl border-2 border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#132018]">
          <h2 className="text-xl font-black">{dict.recommend.splitTitle}</h2>
          <div className="mt-3 space-y-2.5">
            {recommendation.splitSchedule.map((sp, i) => (
              <div key={i} className="rounded-2xl bg-emerald-50 p-3.5 dark:bg-emerald-950/40">
                <div className="font-black text-emerald-900 dark:text-emerald-200">
                  {language === "hi" ? sp.timingHi : sp.timingEn}
                </div>
                <div className="mt-1 text-base font-bold">
                  {dict.recommend.urea}: {sp.ureaKgPerAcre} kg/acre • {dict.recommend.dap}:{" "}
                  {sp.dapKgPerAcre} kg/acre • {dict.recommend.mop}: {sp.mopKgPerAcre} kg/acre
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Organic Options */}
      <section className="rounded-3xl border-2 border-lime-600/40 bg-lime-50 p-4 dark:bg-lime-950/30">
        <h2 className="flex items-center gap-2 text-xl font-black text-lime-950 dark:text-lime-200">
          <Sprout className="h-6 w-6" />
          <span>{dict.recommend.organicTitle}</span>
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {recommendation.organicOptions.map((org) => (
            <div key={org.nameEn} className="rounded-2xl bg-white p-3 font-bold shadow-sm dark:bg-[#132018]">
              <div className="font-black">{language === "hi" ? org.nameHi : org.nameEn}</div>
              <div className="text-sm text-emerald-800 dark:text-emerald-300">
                {org.kgPerAcre} kg/acre ({org.totalKg} kg total)
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">~₹{org.costInr}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Cost & Yield Savings Calculator */}
      <section className="space-y-4 rounded-3xl border-2 border-amber-500 bg-white p-5 shadow-sm dark:bg-[#132018]">
        <h2 className="text-xl font-black">{dict.recommend.usualTitle}</h2>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: "Urea (kg/acre)", val: currentUrea, set: setUsualUrea },
            { label: "DAP (kg/acre)", val: currentDap, set: setUsualDap },
            { label: "MOP (kg/acre)", val: currentMop, set: setUsualMop },
          ].map((u) => (
            <div key={u.label}>
              <label className="block text-xs font-extrabold">{u.label}</label>
              <input
                type="number"
                min={0}
                value={u.val}
                onChange={(e) => u.set(Number(e.target.value))}
                className="mt-1 min-h-[56px] w-full rounded-xl border-2 border-slate-400 px-3 text-lg font-black dark:bg-slate-900"
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            updateFieldSettings({
              usualUreaKgAcre: currentUrea,
              usualDapKgAcre: currentDap,
              usualMopKgAcre: currentMop,
            })
          }
          className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl bg-amber-500 px-5 font-black text-slate-950"
        >
          <Check className="h-5 w-5" />
          <span>{language === "hi" ? "बचत फिर से जोड़ें" : "Recalculate Savings"}</span>
        </button>

        {/* Simple Bar Visual */}
        <div className="space-y-2.5 pt-2">
          <div>
            <div className="flex justify-between text-sm font-extrabold">
              <span>{language === "hi" ? "सामान्य खर्च (अंदाज़ से)" : "Usual Spend (Guesswork)"}</span>
              <span>₹{recommendation.economics.usualCostInr}</span>
            </div>
            <div className="mt-1 h-5 w-full rounded-full bg-slate-200">
              <div
                className="h-5 rounded-full bg-red-500"
                style={{ width: `${(recommendation.economics.usualCostInr / maxCostBar) * 100}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm font-extrabold">
              <span>{language === "hi" ? "मिट्टीमित्र सलाह खर्च" : "MittiMitra Recommended"}</span>
              <span>₹{recommendation.economics.recommendedCostInr}</span>
            </div>
            <div className="mt-1 h-5 w-full rounded-full bg-slate-200">
              <div
                className="h-5 rounded-full bg-emerald-600"
                style={{
                  width: `${Math.max(8, (recommendation.economics.recommendedCostInr / maxCostBar) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-emerald-50 p-3.5 text-center dark:bg-emerald-950/50">
            <IndianRupee className="mx-auto h-6 w-6 text-emerald-700" />
            <div className="text-2xl font-black text-emerald-800 dark:text-emerald-200">
              ₹{recommendation.economics.moneySavedInr}
            </div>
            <div className="text-sm font-bold">{dict.recommend.moneySaved}</div>
          </div>
          <div className="rounded-2xl bg-lime-50 p-3.5 text-center dark:bg-lime-950/40">
            <TrendingUp className="mx-auto h-6 w-6 text-lime-700" />
            <div className="text-2xl font-black text-lime-900 dark:text-lime-200">
              +{recommendation.economics.estimatedYieldGainPct}%
            </div>
            <div className="text-sm font-bold">{dict.recommend.yieldBoost}</div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-3.5 text-center dark:bg-amber-950/40">
            <IndianRupee className="mx-auto h-6 w-6 text-amber-700" />
            <div className="text-2xl font-black text-amber-900 dark:text-amber-200">
              +₹{recommendation.economics.estimatedExtraIncomeInr}
            </div>
            <div className="text-sm font-bold">{dict.recommend.extraIncome}</div>
          </div>
        </div>
      </section>

      {/* Feedback Loop */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#132018]">
        <div className="text-lg font-black">{dict.recommend.feedbackPrompt}</div>
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => sendFeedback(1, true)}
            className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 font-black text-white"
          >
            <ThumbsUp className="h-5 w-5" />
            <span>{dict.recommend.workedYes}</span>
          </button>
          <button
            type="button"
            onClick={() => sendFeedback(-1, false)}
            className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-slate-400 px-4 font-extrabold"
          >
            <ThumbsDown className="h-5 w-5" />
            <span>{dict.recommend.workedNo}</span>
          </button>
        </div>
        {feedbackSent && <p className="mt-2 font-bold text-emerald-700">{feedbackSent}</p>}
      </section>

      <p className="text-center text-sm font-semibold text-slate-600 dark:text-slate-400">
        {dict.common.verifyNote}
      </p>
    </div>
  );
}
