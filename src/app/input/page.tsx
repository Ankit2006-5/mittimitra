"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Camera, CheckCircle2, Cpu, Play, Sliders, WifiOff } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FieldSelector } from "@/components/FieldSelector";
import { SpeakButton } from "@/components/VoiceControls";
import { enqueueOfflineAction } from "@/lib/offlineQueue";
import { useFieldData } from "@/lib/useFieldData";

export default function DataInputPage() {
  const { user, language, dict, isOnline, refreshSyncCount } = useApp();
  const { data, fieldId, reload } = useFieldData(7);

  const [tab, setTab] = useState<"manual" | "ocr" | "iot" | "sim">("manual");
  const [n, setN] = useState(210);
  const [p, setP] = useState(14);
  const [k, setK] = useState(165);
  const [ph, setPh] = useState(6.8);
  const [moisture, setMoisture] = useState(42);
  const [temperature, setTemperature] = useState(25);
  const [sourceType, setSourceType] = useState<"manual" | "ocr">("manual");

  const [busy, setBusy] = useState(false);
  const [ocrNote, setOcrNote] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [anomalyWarning, setAnomalyWarning] = useState<string[]>([]);

  if (!user) {
    return (
      <div className="rounded-3xl bg-white p-6 text-center shadow">
        <Link href="/" className="inline-flex min-h-[56px] items-center rounded-2xl bg-emerald-700 px-6 font-black text-white">
          {dict.nav.home}
        </Link>
      </div>
    );
  }

  const saveReading = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg("");
    setAnomalyWarning([]);

    const payload = {
      fieldId,
      nitrogen: n,
      phosphorus: p,
      potassium: k,
      ph,
      moisture,
      temperature,
      source: sourceType,
    };

    if (!isOnline) {
      enqueueOfflineAction({ url: "/api/readings", method: "POST", body: payload });
      refreshSyncCount();
      setStatusMsg(
        language === "hi"
          ? "ऑफ़लाइन हैं: रीडिंग कतार में सेव हो गई है, इंटरनेट आते ही सिंक हो जाएगी।"
          : "Offline: Reading queued locally and will sync automatically when online."
      );
      setBusy(false);
      return;
    }

    try {
      const res = await fetch("/api/readings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok) {
        setStatusMsg(
          language === "hi" ? "रीडिंग सफलतापूर्वक सेव हो गई!" : "Reading saved successfully!"
        );
        if (json.anomaly?.hasAnomaly) {
          setAnomalyWarning(language === "hi" ? json.anomaly.reasonsHi : json.anomaly.reasonsEn);
        }
        await reload();
      } else {
        setStatusMsg(json.error || "Could not save reading");
      }
    } catch {
      enqueueOfflineAction({ url: "/api/readings", method: "POST", body: payload });
      refreshSyncCount();
      setStatusMsg("Queued offline for sync.");
    } finally {
      setBusy(false);
    }
  };

  const handleCardUpload = async (file: File) => {
    setBusy(true);
    setOcrNote("");
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/ai/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType: file.type }),
      });
      const json = await res.json();
      if (res.ok && json.extracted) {
        if (json.extracted.nitrogen) setN(Number(json.extracted.nitrogen));
        if (json.extracted.phosphorus) setP(Number(json.extracted.phosphorus));
        if (json.extracted.potassium) setK(Number(json.extracted.potassium));
        if (json.extracted.ph) setPh(Number(json.extracted.ph));
        if (json.extracted.moisture) setMoisture(Number(json.extracted.moisture));
        setSourceType("ocr");
        setOcrNote(json.extracted.note || "Values auto-filled. Review and tap Save.");
        setTab("manual");
      }
    } finally {
      setBusy(false);
    }
  };

  const deviceKey = data?.field?.devices?.[0]?.apiKey || "mm_demo_esp32_key_2026";

  const handleSimulate = async (action: "simulate_day" | "simulate_rain") => {
    if (!fieldId) return;
    setBusy(true);
    try {
      await fetch(`/api/fields/${fieldId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      setStatusMsg(
        language === "hi"
          ? "सिमुलेटेड रीडिंग जोड़ दी गई! 'मेरी मिट्टी' देखें।"
          : "Simulated reading added! Check 'My Soil'."
      );
      await reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <FieldSelector />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-[#132018]">
        <h1 className="text-2xl font-black">{dict.nav.input}</h1>
        <SpeakButton
          text={
            language === "hi"
              ? "यहाँ आप हाथ से मिट्टी की जांच डाल सकते हैं, सॉइल हेल्थ कार्ड की फोटो अपलोड कर सकते हैं, या IoT सेंसर जोड़ सकते हैं।"
              : "Here you can enter NPK manually, upload a Soil Health Card photo, connect an ESP32 IoT sensor, or run the simulator."
          }
        />
      </div>

      {/* 3+1 Mode Selector */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setTab("manual")}
          className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 px-3 font-extrabold ${
            tab === "manual"
              ? "border-emerald-700 bg-emerald-700 text-white"
              : "border-slate-300 bg-white dark:bg-[#132018]"
          }`}
        >
          <Sliders className="h-5 w-5" />
          <span>{language === "hi" ? "हाथ से भरें" : "Manual"}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("ocr")}
          className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 px-3 font-extrabold ${
            tab === "ocr"
              ? "border-emerald-700 bg-emerald-700 text-white"
              : "border-slate-300 bg-white dark:bg-[#132018]"
          }`}
        >
          <Camera className="h-5 w-5" />
          <span>{language === "hi" ? "कार्ड फोटो" : "Card Photo"}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("iot")}
          className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 px-3 font-extrabold ${
            tab === "iot"
              ? "border-emerald-700 bg-emerald-700 text-white"
              : "border-slate-300 bg-white dark:bg-[#132018]"
          }`}
        >
          <Cpu className="h-5 w-5" />
          <span>{language === "hi" ? "IoT सेंसर" : "IoT Sensor"}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("sim")}
          className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 px-3 font-extrabold ${
            tab === "sim"
              ? "border-emerald-700 bg-emerald-700 text-white"
              : "border-slate-300 bg-white dark:bg-[#132018]"
          }`}
        >
          <Play className="h-5 w-5" />
          <span>{language === "hi" ? "सिम्युलेटर" : "Simulator"}</span>
        </button>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-2xl border-2 border-emerald-600 bg-emerald-50 p-4 font-extrabold text-emerald-950">
          {isOnline ? <CheckCircle2 className="h-6 w-6" /> : <WifiOff className="h-6 w-6" />}
          <span>{statusMsg}</span>
        </div>
      )}

      {anomalyWarning.length > 0 && (
        <div className="rounded-2xl border-2 border-amber-600 bg-amber-100 p-4 font-bold text-amber-950">
          {anomalyWarning.join(" ")}
        </div>
      )}

      {tab === "manual" && (
        <form
          onSubmit={saveReading}
          className="space-y-4 rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#132018]"
        >
          {ocrNote && (
            <div className="rounded-2xl bg-sky-50 p-3 text-sm font-bold text-sky-900">
              {ocrNote}
            </div>
          )}

          {[
            { label: dict.dashboard.nitrogen, val: n, set: setN, min: 0, max: 700, step: 5, unit: "kg/ha" },
            { label: dict.dashboard.phosphorus, val: p, set: setP, min: 0, max: 80, step: 1, unit: "kg/ha" },
            { label: dict.dashboard.potassium, val: k, set: setK, min: 0, max: 500, step: 5, unit: "kg/ha" },
            { label: dict.dashboard.moisture, val: moisture, set: setMoisture, min: 0, max: 100, step: 1, unit: "%" },
            { label: dict.dashboard.temperature, val: temperature, set: setTemperature, min: 5, max: 50, step: 1, unit: "°C" },
            { label: dict.dashboard.ph, val: ph, set: setPh, min: 4.0, max: 9.5, step: 0.1, unit: "pH" },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-slate-200 p-3 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <label className="text-lg font-black">{item.label}</label>
                <span className="text-xl font-black text-emerald-700 dark:text-emerald-300">
                  {item.val} {item.unit}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => item.set(Math.max(item.min, Number((item.val - item.step).toFixed(1))))}
                  className="min-h-[56px] min-w-[56px] rounded-2xl border-2 border-slate-400 text-2xl font-black"
                >
                  -
                </button>
                <input
                  type="range"
                  min={item.min}
                  max={item.max}
                  step={item.step}
                  value={item.val}
                  onChange={(e) => item.set(Number(e.target.value))}
                  className="h-3 flex-1 accent-emerald-700"
                />
                <button
                  type="button"
                  onClick={() => item.set(Math.min(item.max, Number((item.val + item.step).toFixed(1))))}
                  className="min-h-[56px] min-w-[56px] rounded-2xl border-2 border-slate-400 text-2xl font-black"
                >
                  +
                </button>
              </div>
            </div>
          ))}

          <button
            type="submit"
            disabled={busy}
            className="min-h-[60px] w-full rounded-2xl bg-emerald-700 text-xl font-black text-white shadow-md"
          >
            {dict.common.save}
          </button>
        </form>
      )}

      {tab === "ocr" && (
        <div className="space-y-4 rounded-3xl border-2 border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#132018]">
          <h2 className="text-xl font-black">
            {language === "hi"
              ? "सॉइल हेल्थ कार्ड / लैब रिपोर्ट की फोटो डालें"
              : "Upload Soil Health Card / Lab Report Photo"}
          </h2>
          <p className="text-base font-medium text-slate-600 dark:text-slate-300">
            {language === "hi"
              ? "AI फोटो से N, P, K और pH पढ़कर फॉर्म में अपने आप भर देगा।"
              : "AI will read N, P, K and pH from your card photo and pre-fill the form."}
          </p>
          <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-emerald-700 bg-emerald-50 p-6 text-center font-extrabold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <Camera className="mb-2 h-10 w-10" />
            <span>{busy ? dict.common.loading : language === "hi" ? "फोटो चुनें या कैमरा खोलें" : "Choose Photo or Take Picture"}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleCardUpload(file);
              }}
            />
          </label>
        </div>
      )}

      {tab === "iot" && (
        <div className="space-y-4 rounded-3xl border-2 border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#132018]">
          <h2 className="text-xl font-black">ESP32 + RS485 NPK Sensor API</h2>
          <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-900">
            <div className="text-sm font-bold text-slate-600 dark:text-slate-300">Device API Key:</div>
            <code className="mt-1 block break-all text-base font-black text-emerald-700 dark:text-emerald-300">
              {deviceKey}
            </code>
          </div>
          <pre className="overflow-x-auto rounded-2xl bg-slate-950 p-4 text-xs text-emerald-300">
{`curl -X POST http://localhost:3000/api/readings \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${deviceKey}" \\
  -d '{"nitrogen":215,"phosphorus":15.2,"potassium":170,"ph":6.8,"moisture":42,"temperature":24}'`}
          </pre>
          <Link
            href="/docs"
            className="inline-flex min-h-[56px] items-center rounded-2xl bg-emerald-700 px-5 font-black text-white"
          >
            {language === "hi" ? "ESP32 कोड और डॉक्यूमेंट देखें →" : "View ESP32 Sketch & API Docs →"}
          </Link>
        </div>
      )}

      {tab === "sim" && (
        <div className="space-y-4 rounded-3xl border-2 border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#132018]">
          <h2 className="text-xl font-black">
            {language === "hi" ? "सेंसर सिमुलेशन मोड" : "Simulated Sensor Mode"}
          </h2>
          <p className="text-base font-medium">
            {language === "hi"
              ? "हमारे शोध के अनुसार नाइट्रोजन (N) तेज़ी से घटता है और बारिश में बहता है, जबकि फॉस्फोरस (P) स्थिर रहता है।"
              : "Matches our VGU research findings: Nitrogen fluctuates daily & leaches with rain, Potassium varies moderately, Phosphorus stays stable."}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSimulate("simulate_day")}
              className="min-h-[56px] flex-1 rounded-2xl bg-emerald-700 px-4 font-black text-white"
            >
              {dict.dashboard.simulateDay}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSimulate("simulate_rain")}
              className="min-h-[56px] flex-1 rounded-2xl bg-sky-600 px-4 font-black text-white"
            >
              {dict.dashboard.simulateRain}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
