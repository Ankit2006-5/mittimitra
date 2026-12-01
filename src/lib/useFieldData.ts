"use client";

import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { cacheFieldSnapshot, getCachedFieldSnapshot } from "@/lib/offlineQueue";
import type { CropConfig, RecommendationOutput, ThresholdsConfig } from "@/lib/types";
import type { NutrientForecast } from "@/lib/forecast";
import type { AnomalyCheckResult } from "@/lib/anomaly";
import type { WeatherAdvisory } from "@/lib/weather";

export interface FieldReading {
  id?: string;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  moisture: number;
  temperature: number;
  source: string;
  anomalyFlag: boolean;
  anomalyNote: string | null;
  recordedAt: string;
}

export interface FieldBundle {
  field: {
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
    devices: Array<{ id: string; name: string; apiKey: string; lastSeenAt: string | null }>;
  };
  crop: CropConfig;
  thresholds: ThresholdsConfig;
  latest: FieldReading;
  deltas: { N: number; P: number; K: number; moisture: number; temperature: number; ph: number };
  readings: FieldReading[];
  recommendation: RecommendationOutput;
  forecasts: NutrientForecast[];
  anomaly: AnomalyCheckResult;
  weather: WeatherAdvisory;
  todayAdvice: { en: string; hi: string };
}

export function useFieldData(days = 90) {
  const { user, activeFieldId, isOnline } = useApp();
  const [data, setData] = useState<FieldBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fieldId = activeFieldId || user?.fields?.[0]?.id || "";

  const reload = useCallback(async () => {
    if (!fieldId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/fields/${fieldId}?days=${days}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed");
      const json = (await res.json()) as FieldBundle;
      setData(json);
      cacheFieldSnapshot(fieldId, json);
    } catch {
      const cached = getCachedFieldSnapshot<FieldBundle>(fieldId);
      if (cached) {
        setData(cached);
      } else {
        setError(
          isOnline
            ? "Could not load field data right now."
            : "Offline and no cached data for this field yet."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [fieldId, days, isOnline]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, reload, fieldId };
}
