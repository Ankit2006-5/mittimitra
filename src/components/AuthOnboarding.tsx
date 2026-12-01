"use client";

import React, { useState } from "react";
import { Check, Globe, MapPin, Phone, Sprout, UserCheck } from "lucide-react";
import { useApp } from "./AppProvider";
import { SpeakButton } from "./VoiceControls";
import { LanguagePickerModal } from "./LanguagePickerModal";

export function AuthScreen() {
  const { language, dict, refreshUser, setLanguage } = useApp();
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const welcomeVoice =
    language === "hi"
      ? "मिट्टीमित्र में आपका स्वागत है। मोबाइल नंबर से लॉगिन करें, डेमो किसान बटन दबाएं, या मेहमान के रूप में आगे बढ़ें।"
      : "Welcome to MittiMitra. Sign in with your mobile number, try the Demo Farmer button, or continue as guest.";

  const handleSendOtp = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_otp", phone }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to send OTP");
      else setOtpSent(true);
    } catch {
      setError("Network error. Check internet.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify_otp", phone, otp }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Wrong OTP");
      else await refreshUser();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const handleQuickAction = async (action: "demo_farmer" | "guest") => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, language }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Could not sign in");
      else await refreshUser();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-4 py-2">
      {/* Illustrated Agri-Tech Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-800 via-green-800 to-teal-900 p-5 text-white shadow-xl shadow-emerald-950/20">
        {/* Decorative farm horizon & sun */}
        <svg
          viewBox="0 0 400 120"
          className="pointer-events-none absolute bottom-0 right-0 h-28 w-full opacity-25"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <circle cx="330" cy="30" r="24" fill="#fbbf24" />
          <path d="M0 95 Q100 55 210 85 T400 70 L400 120 L0 120 Z" fill="#86efac" />
          <path d="M0 108 Q150 75 290 100 T400 90 L400 120 L0 120 Z" fill="#4ade80" />
        </svg>

        <div className="relative flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-200 ring-1 ring-amber-300/40">
              🌾 VGU TDP 2026 • स्मार्ट कृषि मित्र
            </span>
            <h1 className="mt-2.5 text-2xl font-black tracking-tight sm:text-3xl">
              {dict.auth.welcome}
            </h1>
            <p className="mt-1 text-base font-semibold text-emerald-100">
              {dict.auth.subtitle}
            </p>
          </div>
          <SpeakButton
            text={welcomeVoice}
            compact
            className="shrink-0 border-white/40 bg-white !text-emerald-900 shadow-md"
          />
        </div>

        <div className="relative mt-4 grid grid-cols-3 gap-2 text-center text-xs font-extrabold">
          <div className="rounded-2xl bg-white/10 px-2 py-2 backdrop-blur-sm">
            🌱 {language === "hi" ? "NPK मिट्टी जांच" : "NPK Soil Check"}
          </div>
          <div className="rounded-2xl bg-white/10 px-2 py-2 backdrop-blur-sm">
            💰 {language === "hi" ? "खाद की बचत" : "Save Fertilizer"}
          </div>
          <div className="rounded-2xl bg-white/10 px-2 py-2 backdrop-blur-sm">
            🗣️ {language === "hi" ? "आवाज़ से मदद" : "Voice AI Help"}
          </div>
        </div>
      </div>

      <div className="surface-card rounded-3xl p-5 sm:p-6">
        {/* Language Quick Pick */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setLanguage("hi")}
            className={`min-h-[56px] rounded-2xl border-2 text-lg font-extrabold transition active:scale-95 ${
              language === "hi"
                ? "border-emerald-700 bg-emerald-700 text-white shadow-md"
                : "border-stone-300 bg-stone-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            }`}
          >
            🇮🇳 हिन्दी
          </button>
          <button
            type="button"
            onClick={() => setLanguage("en")}
            className={`min-h-[56px] rounded-2xl border-2 text-lg font-extrabold transition active:scale-95 ${
              language === "en"
                ? "border-emerald-700 bg-emerald-700 text-white shadow-md"
                : "border-stone-300 bg-stone-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            }`}
          >
            🇬🇧 English
          </button>
        </div>

        <button
          type="button"
          onClick={() => setLangModalOpen(true)}
          className="mt-2.5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-700/40 bg-emerald-50/70 px-4 text-base font-extrabold text-emerald-950 transition hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <Globe className="h-5 w-5" />
          <span>
            {language === "en"
              ? "All 22 Indian Languages (ਪੰਜਾਬੀ, தமிழ், मराठी...)"
              : "भारत की सभी 22 भाषाएं चुनें (ਪੰਜਾਬੀ, தமிழ், मराठी...)"}
          </span>
        </button>

        <LanguagePickerModal open={langModalOpen} onClose={() => setLangModalOpen(false)} />

        {/* One-tap Demo Farmer & Guest */}
        <div className="mt-5 space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleQuickAction("demo_farmer")}
            className="flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl border-b-4 border-emerald-950 bg-gradient-to-r from-emerald-600 to-green-700 px-5 py-3 text-xl font-black text-white shadow-lg shadow-emerald-900/20 transition hover:brightness-105 active:translate-y-0.5"
          >
            <UserCheck className="h-7 w-7 shrink-0" />
            <span>{dict.auth.demoFarmerLogin}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleQuickAction("guest")}
            className="flex min-h-[58px] w-full items-center justify-center gap-3 rounded-2xl border-2 border-emerald-700/70 bg-emerald-50 px-5 py-3 text-lg font-extrabold text-emerald-950 transition hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100"
          >
            <Sprout className="h-6 w-6 shrink-0" />
            <span>{dict.auth.continueGuest}</span>
          </button>
        </div>

        {/* Mobile + OTP */}
        <div className="mt-6 border-t-2 border-stone-200 pt-5 dark:border-slate-800">
          <label className="block text-base font-bold text-slate-800 dark:text-slate-200">
            <Phone className="mr-1.5 inline h-5 w-5 text-emerald-700" />
            {dict.auth.phonePlaceholder}
          </label>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
            placeholder="9876543210"
            className="mt-2 min-h-[56px] w-full rounded-2xl border-2 border-stone-400 bg-stone-50 px-4 text-xl font-bold text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
          />

          {!otpSent ? (
            <button
              type="button"
              disabled={busy || phone.length < 10}
              onClick={handleSendOtp}
              className="mt-3 min-h-[56px] w-full rounded-2xl border-b-4 border-amber-700 bg-gradient-to-r from-amber-400 to-amber-500 px-5 text-lg font-black text-slate-950 shadow disabled:opacity-50"
            >
              {dict.auth.sendOtp}
            </button>
          ) : (
            <div className="mt-3 space-y-3">
              <input
                type="tel"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder={dict.auth.enterOtp}
                className="min-h-[56px] w-full rounded-2xl border-2 border-emerald-600 bg-white px-4 text-xl font-bold text-slate-900 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                disabled={busy || otp.length < 4}
                onClick={handleVerifyOtp}
                className="min-h-[56px] w-full rounded-2xl bg-emerald-700 px-5 text-lg font-black text-white disabled:opacity-50"
              >
                {dict.auth.verifyLogin}
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-3 rounded-xl bg-red-100 p-3 text-base font-bold text-red-900">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function OnboardingWizard() {
  const { language, dict, crops, districts, setLanguage, refreshUser } = useApp();
  const [step, setStep] = useState(1);
  const [district, setDistrict] = useState("Jaipur");
  const [cropId, setCropId] = useState("wheat");
  const [areaAcres, setAreaAcres] = useState(2);
  const [saving, setSaving] = useState(false);

  const handleFinish = async () => {
    setSaving(true);
    try {
      await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          district,
          cropId,
          areaAcres,
          onboarded: true,
        }),
      });
      await refreshUser();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg rounded-3xl border-2 border-emerald-700/30 bg-white p-6 shadow-md dark:border-emerald-800 dark:bg-[#132018]">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-black text-emerald-900 dark:text-emerald-200">
          {dict.onboarding.title}
        </h1>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-base font-extrabold text-emerald-900">
          {step}/4
        </span>
      </div>

      {step === 1 && (
        <div className="mt-5 space-y-4">
          <h2 className="text-xl font-extrabold">{dict.onboarding.step1}</h2>
          <div className="grid grid-cols-1 gap-3">
            <button
              type="button"
              onClick={() => {
                setLanguage("hi");
                setStep(2);
              }}
              className="min-h-[68px] rounded-2xl border-2 border-emerald-700 bg-emerald-50 text-2xl font-black text-emerald-950 hover:bg-emerald-100"
            >
              🇮🇳 हिन्दी (Hindi)
            </button>
            <button
              type="button"
              onClick={() => {
                setLanguage("en");
                setStep(2);
              }}
              className="min-h-[68px] rounded-2xl border-2 border-slate-300 bg-slate-50 text-2xl font-black text-slate-900 hover:bg-slate-100"
            >
              🇬🇧 English
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="mt-5 space-y-4">
          <h2 className="text-xl font-extrabold">
            <MapPin className="mr-1 inline h-6 w-6" />
            {dict.onboarding.step2}
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {(districts.length > 0 ? districts : ["Jaipur", "Lucknow", "Ludhiana", "Indore", "Pune", "Patna"]).map(
              (d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDistrict(d)}
                  className={`min-h-[56px] rounded-2xl border-2 px-3 text-lg font-extrabold ${
                    district === d
                      ? "border-emerald-700 bg-emerald-700 text-white"
                      : "border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  }`}
                >
                  {d}
                </button>
              )
            )}
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[56px] flex-1 rounded-2xl border-2 border-slate-400 font-bold"
            >
              {dict.common.back}
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="min-h-[56px] flex-1 rounded-2xl bg-emerald-700 font-black text-white"
            >
              {dict.common.next}
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="mt-5 space-y-4">
          <h2 className="text-xl font-extrabold">{dict.onboarding.step3}</h2>
          <div className="grid grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
            {crops.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCropId(c.id)}
                className={`flex min-h-[64px] items-center gap-2 rounded-2xl border-2 px-3 text-left text-base font-extrabold ${
                  cropId === c.id
                    ? "border-emerald-700 bg-emerald-700 text-white"
                    : "border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                }`}
              >
                <span className="text-2xl">{c.icon}</span>
                <span>{language === "hi" ? c.nameHi : c.nameEn}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="min-h-[56px] flex-1 rounded-2xl border-2 border-slate-400 font-bold"
            >
              {dict.common.back}
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="min-h-[56px] flex-1 rounded-2xl bg-emerald-700 font-black text-white"
            >
              {dict.common.next}
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="mt-5 space-y-4">
          <h2 className="text-xl font-extrabold">{dict.onboarding.step4}</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {[1, 2, 3, 5, 8, 10].map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAreaAcres(a)}
                className={`min-h-[60px] rounded-2xl border-2 text-xl font-black ${
                  areaAcres === a
                    ? "border-emerald-700 bg-emerald-700 text-white"
                    : "border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                }`}
              >
                {a} {dict.common.acre}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => setAreaAcres((v) => Math.max(0.5, v - 0.5))}
              className="min-h-[56px] min-w-[56px] rounded-2xl border-2 border-slate-400 text-2xl font-black"
            >
              -
            </button>
            <span className="text-2xl font-black">
              {areaAcres} {dict.common.acre}
            </span>
            <button
              type="button"
              onClick={() => setAreaAcres((v) => Math.min(100, v + 0.5))}
              className="min-h-[56px] min-w-[56px] rounded-2xl border-2 border-slate-400 text-2xl font-black"
            >
              +
            </button>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="min-h-[56px] flex-1 rounded-2xl border-2 border-slate-400 font-bold"
            >
              {dict.common.back}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-700 font-black text-white"
            >
              <Check className="h-6 w-6" />
              <span>{dict.onboarding.finish}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
