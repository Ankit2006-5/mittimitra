"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getDictionary, isSupportedLanguage, type Dictionary } from "@/i18n";
import { flushOfflineQueue, getOfflineQueue } from "@/lib/offlineQueue";
import type { CropConfig } from "@/lib/types";

export interface ClientField {
  id: string;
  name: string;
  cropId: string;
  cropStage: string;
  areaAcres: number;
  latitude: number;
  longitude: number;
  usualUreaKgAcre: number;
  usualDapKgAcre: number;
  usualMopKgAcre: number;
  crop: {
    id: string;
    nameEn: string;
    nameHi: string;
    icon: string;
    season: string;
  };
  devices?: Array<{ id: string; name: string; apiKey: string; lastSeenAt: string | null }>;
}

export interface ClientUser {
  id: string;
  phone: string | null;
  name: string;
  language: string;
  state: string;
  district: string;
  isGuest: boolean;
  onboarded: boolean;
  fields: ClientField[];
}

interface AppContextValue {
  user: ClientUser | null;
  crops: CropConfig[];
  districts: string[];
  loading: boolean;
  language: string;
  dict: Dictionary;
  theme: "light" | "dark";
  isOnline: boolean;
  pendingSyncCount: number;
  activeFieldId: string;
  setActiveFieldId: (id: string) => void;
  toggleLanguage: () => Promise<void>;
  setLanguage: (lang: string) => Promise<void>;
  toggleTheme: () => void;
  refreshUser: () => Promise<void>;
  refreshSyncCount: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [crops, setCrops] = useState<CropConfig[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [language, setLangState] = useState<string>("hi");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [isOnline, setIsOnline] = useState(true);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [activeFieldId, setActiveFieldId] = useState("");

  const refreshSyncCount = useCallback(() => {
    setPendingSyncCount(getOfflineQueue().length);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/user", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setCrops(data.crops || []);
      setDistricts(data.districts || []);
      setUser(data.user || null);
      if (data.user) {
        const storedLang = localStorage.getItem("mm_lang");
        const nextLang =
          storedLang && isSupportedLanguage(storedLang)
            ? storedLang
            : data.user.language && isSupportedLanguage(data.user.language)
              ? data.user.language
              : "hi";
        setLangState(nextLang);
        if (data.user.fields?.length > 0) {
          setActiveFieldId((prev) =>
            data.user.fields.some((f: ClientField) => f.id === prev)
              ? prev
              : data.user.fields[0].id
          );
        }
      }
    } catch {
      // offline fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem("mm_theme");
    if (savedTheme === "dark") {
      setTheme("dark");
      document.documentElement.classList.add("dark");
    }
    const savedLang = localStorage.getItem("mm_lang");
    if (savedLang && isSupportedLanguage(savedLang)) {
      setLangState(savedLang);
    }

    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    refreshSyncCount();
    refreshUser();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const handleOnline = async () => {
      setIsOnline(true);
      await flushOfflineQueue();
      refreshSyncCount();
      refreshUser();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshSyncCount, refreshUser]);

  const setLanguage = async (lang: string) => {
    const safe = isSupportedLanguage(lang) ? lang : "hi";
    setLangState(safe);
    localStorage.setItem("mm_lang", safe);
    if (user && isOnline) {
      await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: safe }),
      }).catch(() => {});
    }
  };

  const toggleLanguage = async () => {
    await setLanguage(language === "hi" ? "en" : "hi");
  };

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("mm_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  return (
    <AppContext.Provider
      value={{
        user,
        crops,
        districts,
        loading,
        language,
        dict: getDictionary(language),
        theme,
        isOnline,
        pendingSyncCount,
        activeFieldId,
        setActiveFieldId,
        toggleLanguage,
        setLanguage,
        toggleTheme,
        refreshUser,
        refreshSyncCount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
