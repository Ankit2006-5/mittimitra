"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BellRing, Check, CloudRain, CloudSun, Sun } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { SpeakButton } from "@/components/VoiceControls";
import { useFieldData } from "@/lib/useFieldData";

interface AlertItem {
  id: string;
  type: string;
  severity: string;
  titleEn: string;
  titleHi: string;
  messageEn: string;
  messageHi: string;
  isRead: boolean;
  createdAt: string;
}

export default function WeatherAndAlertsPage() {
  const { user, language, dict } = useApp();
  const { data, loading, fieldId } = useFieldData(7);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [notifStatus, setNotifStatus] = useState("");

  const loadAlerts = async () => {
    try {
      const res = await fetch("/api/alerts", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setAlerts(json.alerts || []);
      }
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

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

  const { weather } = data;
  const adviceText = language === "hi" ? weather.advisoryHi : weather.advisoryEn;

  const enableBrowserPush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifStatus(
        language === "hi" ? "ब्राउज़र अलर्ट सपोर्ट नहीं करता।" : "Browser notifications unsupported."
      );
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      new Notification("MittiMitra", {
        body: adviceText,
        icon: "/icon.svg",
      });
      setNotifStatus(language === "hi" ? "अलर्ट चालू हो गए!" : "Notifications enabled!");
    } else {
      setNotifStatus(language === "hi" ? "अनुमति अस्वीकृत की गई।" : "Permission denied.");
    }
  };

  const triggerTestAlert = async () => {
    await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fieldId }),
    });
    await loadAlerts();
  };

  const markRead = async (alertId: string) => {
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alertId }),
    });
    await loadAlerts();
  };

  return (
    <div className="space-y-5">
      {/* Weather Fertilizer Advisory */}
      <section
        className={`rounded-3xl border-2 p-5 shadow-md ${
          weather.shouldDelayFertilizer
            ? "border-amber-600 bg-amber-100 text-amber-950"
            : "border-sky-600 bg-sky-700 text-white"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm font-black uppercase">
              {weather.locationLabel} {weather.isFallback ? "(Offline Cache)" : ""}
            </div>
            <h1 className="mt-1 text-2xl font-black">{dict.nav.weather}</h1>
            <p className="mt-2 text-lg font-bold">{adviceText}</p>
          </div>
          <SpeakButton
            text={adviceText}
            className={weather.shouldDelayFertilizer ? "" : "border-white bg-white !text-sky-900"}
          />
        </div>
      </section>

      {/* 5-Day Forecast Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {weather.days.map((d) => {
          const rainy = d.rainMm >= 3 || d.rainProbPct >= 50;
          const Icon = rainy ? CloudRain : d.rainProbPct >= 25 ? CloudSun : Sun;
          return (
            <div
              key={d.date}
              className={`rounded-3xl border-2 p-3.5 text-center shadow-sm ${
                rainy
                  ? "border-sky-500 bg-sky-50 text-sky-950"
                  : "border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#132018] dark:text-white"
              }`}
            >
              <div className="text-sm font-black">{d.date.slice(5)}</div>
              <Icon className="mx-auto my-2 h-9 w-9 text-amber-500" />
              <div className="text-lg font-black">
                {d.tempMaxC}° / {d.tempMinC}°
              </div>
              <div className="mt-1 text-sm font-extrabold text-sky-700 dark:text-sky-300">
                💧 {d.rainProbPct}% ({d.rainMm} mm)
              </div>
            </div>
          );
        })}
      </section>

      {/* Alerts & Reminders */}
      <section id="alerts" className="space-y-3 rounded-3xl border-2 border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#132018]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-2xl font-black">
            <Bell className="h-6 w-6 text-amber-600" />
            <span>{dict.nav.alerts}</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={enableBrowserPush}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl bg-amber-500 px-4 text-sm font-black text-slate-950"
            >
              <BellRing className="h-4 w-4" />
              <span>{language === "hi" ? "फोन अलर्ट चालू करें" : "Enable Alerts"}</span>
            </button>
            <button
              type="button"
              onClick={triggerTestAlert}
              className="inline-flex min-h-[48px] items-center rounded-2xl border-2 border-emerald-700 px-3 text-sm font-extrabold text-emerald-800 dark:text-emerald-200"
            >
              {language === "hi" ? "+ जांच रिमाइंडर" : "+ Test Reminder"}
            </button>
          </div>
        </div>

        {notifStatus && <p className="font-bold text-emerald-700">{notifStatus}</p>}

        <div className="space-y-3">
          {alerts.map((al) => {
            const title = language === "hi" ? al.titleHi : al.titleEn;
            const msg = language === "hi" ? al.messageHi : al.messageEn;
            return (
              <div
                key={al.id}
                className={`rounded-2xl border-2 p-4 ${
                  al.isRead
                    ? "border-slate-200 bg-slate-50 opacity-80 dark:border-slate-800 dark:bg-slate-900"
                    : "border-amber-500 bg-amber-50 text-slate-950"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-lg font-black">{title}</div>
                    <p className="mt-1 text-base font-bold">{msg}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <SpeakButton text={`${title}. ${msg}`} compact />
                    {!al.isRead && (
                      <button
                        type="button"
                        onClick={() => markRead(al.id)}
                        className="inline-flex min-h-[48px] items-center gap-1 rounded-xl border border-slate-400 bg-white px-3 text-sm font-bold text-slate-900"
                      >
                        <Check className="h-4 w-4" />
                        <span>OK</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
