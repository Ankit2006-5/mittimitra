"use client";

import React, { useState } from "react";
import { Download, Lock, Save, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { CropConfig, ThresholdsConfig } from "@/lib/types";

interface AdminUser {
  id: string;
  name: string;
  phone: string | null;
  district: string;
  fields: Array<{
    id: string;
    name: string;
    areaAcres: number;
    cropStage: string;
    crop: { nameEn: string };
    readings: Array<{ nitrogen: number; phosphorus: number; potassium: number }>;
  }>;
}

export default function AdminPage() {
  const { language } = useApp();
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [error, setError] = useState("");
  const [thresholds, setThresholds] = useState<ThresholdsConfig | null>(null);
  const [crops, setCrops] = useState<CropConfig[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [feedbackCount, setFeedbackCount] = useState({ positive: 0, negative: 0 });
  const [savedMsg, setSavedMsg] = useState("");

  const loginAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch(`/api/admin`, {
      headers: { "x-admin-pin": pin },
    });
    if (!res.ok) {
      setError("Wrong PIN (dev PIN is 2026)");
      return;
    }
    const json = await res.json();
    setThresholds(json.thresholds);
    setCrops(json.crops || []);
    setUsers(json.users || []);
    const pos = (json.feedbacks || []).filter((f: { rating: number }) => f.rating > 0).length;
    const neg = (json.feedbacks || []).filter((f: { rating: number }) => f.rating < 0).length;
    setFeedbackCount({ positive: pos, negative: neg });
    setAuthed(true);
  };

  const saveThresholds = async () => {
    if (!thresholds) return;
    setSavedMsg("");
    const res = await fetch("/api/admin", {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-admin-pin": pin },
      body: JSON.stringify({ thresholds, crops }),
    });
    if (res.ok) setSavedMsg("Thresholds & crop targets updated!");
  };

  if (!authed) {
    return (
      <form
        onSubmit={loginAdmin}
        className="mx-auto max-w-md space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6 shadow-md dark:bg-[#132018]"
      >
        <div className="flex items-center gap-2 text-2xl font-black">
          <Lock className="h-7 w-7 text-emerald-700" />
          <h1>Agri-Expert / Admin Panel</h1>
        </div>
        <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
          Enter Expert PIN (dev default: <code>2026</code>)
        </p>
        <input
          type="password"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="PIN"
          className="min-h-[56px] w-full rounded-2xl border-2 border-slate-400 px-4 text-xl font-black dark:bg-slate-900"
        />
        <button
          type="submit"
          className="min-h-[56px] w-full rounded-2xl bg-emerald-700 font-black text-white"
        >
          Unlock Expert Panel
        </button>
        {error && <p className="font-bold text-red-600">{error}</p>}
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-5 shadow-sm dark:bg-[#132018]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-7 w-7 text-emerald-700" />
          <h1 className="text-2xl font-black">Agri-Expert Panel</h1>
        </div>
        <a
          href={`/api/admin?format=csv&pin=${encodeURIComponent(pin)}`}
          className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl bg-emerald-700 px-5 font-black text-white"
        >
          <Download className="h-5 w-5" />
          <span>Export Farmers CSV</span>
        </a>
      </div>

      {/* Feedback Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-emerald-50 p-4 text-center font-black text-emerald-900">
          👍 {language === "hi" ? "लाभकारी सलाह" : "Helpful Advice"}: {feedbackCount.positive}
        </div>
        <div className="rounded-2xl bg-amber-50 p-4 text-center font-black text-amber-900">
          👎 {language === "hi" ? "सुधार की जरूरत" : "Needs Improvement"}: {feedbackCount.negative}
        </div>
      </div>

      {/* Editable ICAR Thresholds */}
      {thresholds && (
        <section className="space-y-4 rounded-3xl border-2 border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#132018]">
          <h2 className="text-xl font-black">ICAR Soil Thresholds (kg/ha)</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(["N", "P", "K"] as const).map((nut) => (
              <div key={nut} className="rounded-2xl border p-3 space-y-2">
                <div className="font-black">{nut} Thresholds</div>
                <label className="block text-xs font-bold">
                  Low Max:
                  <input
                    type="number"
                    value={thresholds.nutrients[nut].lowMax}
                    onChange={(e) =>
                      setThresholds({
                        ...thresholds,
                        nutrients: {
                          ...thresholds.nutrients,
                          [nut]: { ...thresholds.nutrients[nut], lowMax: Number(e.target.value) },
                        },
                      })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border px-2 font-bold dark:bg-slate-900"
                  />
                </label>
                <label className="block text-xs font-bold">
                  Medium Max:
                  <input
                    type="number"
                    value={thresholds.nutrients[nut].mediumMax}
                    onChange={(e) =>
                      setThresholds({
                        ...thresholds,
                        nutrients: {
                          ...thresholds.nutrients,
                          [nut]: {
                            ...thresholds.nutrients[nut],
                            mediumMax: Number(e.target.value),
                          },
                        },
                      })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border px-2 font-bold dark:bg-slate-900"
                  />
                </label>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={saveThresholds}
            className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl bg-emerald-700 px-5 font-black text-white"
          >
            <Save className="h-5 w-5" />
            <span>Save Config</span>
          </button>
          {savedMsg && <p className="font-bold text-emerald-700">{savedMsg}</p>}
        </section>
      )}

      {/* Registered Farmers & Fields */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#132018]">
        <h2 className="text-xl font-black">Farmers & Fields ({users.length})</h2>
        <div className="mt-3 space-y-2.5">
          {users.map((u) => (
            <div key={u.id} className="rounded-2xl border p-3">
              <div className="font-black">
                {u.name} ({u.phone || "Guest"}) — {u.district}
              </div>
              {u.fields.map((f) => (
                <div key={f.id} className="mt-1 text-sm font-bold text-slate-600 dark:text-slate-300">
                  • {f.name}: {f.crop.nameEn} ({f.areaAcres} ac, {f.cropStage}) — N:
                  {f.readings[0]?.nitrogen ?? "-"} / P:{f.readings[0]?.phosphorus ?? "-"} / K:
                  {f.readings[0]?.potassium ?? "-"}
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
