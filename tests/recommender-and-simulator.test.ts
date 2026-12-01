import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { generateSimulatedReadings } from "../src/lib/simulator";
import { generateRecommendation } from "../src/lib/recommender";
import { detectSensorAnomaly } from "../src/lib/anomaly";
import { forecastNPK } from "../src/lib/forecast";
import { getDictionary, getSpeechLocale, SUPPORTED_LANGUAGES } from "../src/i18n";
import type { CropConfig, ThresholdsConfig } from "../src/lib/types";

const thresholds = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "config", "thresholds.json"), "utf-8")
) as ThresholdsConfig;
const crops = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "config", "crops.json"), "utf-8")
) as CropConfig[];
const wheat = crops.find((c) => c.id === "wheat")!;

function variance(arr: number[]): number {
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  return arr.reduce((acc, v) => acc + (v - mean) ** 2, 0) / arr.length;
}

describe("Data Simulator (VGU TDP 2026 Research Findings)", () => {
  it("seeds 90 days with N daily variance > K daily variance > P daily variance", () => {
    const series = generateSimulatedReadings({ days: 90, seed: 2026 });
    expect(series).toHaveLength(90);

    const dN: number[] = [];
    const dK: number[] = [];
    const dP: number[] = [];
    for (let i = 1; i < series.length; i++) {
      dN.push(series[i].nitrogen - series[i - 1].nitrogen);
      dK.push(series[i].potassium - series[i - 1].potassium);
      dP.push(series[i].phosphorus - series[i - 1].phosphorus);
    }

    const varN = variance(dN);
    const varK = variance(dK);
    const varP = variance(dP);

    expect(varN).toBeGreaterThan(varK);
    expect(varK).toBeGreaterThan(varP);
  });
});

describe("Deterministic Fertilizer Recommendation Engine", () => {
  it("recommends Urea/DAP/MOP and savings when soil nutrients are low", () => {
    const rec = generateRecommendation({
      reading: {
        nitrogen: 180,
        phosphorus: 7.5,
        potassium: 90,
        ph: 6.8,
        moisture: 42,
        temperature: 22,
      },
      crop: wheat,
      thresholds,
      stage: "sowing",
      areaAcres: 2,
      usualPractice: { ureaKgPerAcre: 90, dapKgPerAcre: 50, mopKgPerAcre: 30 },
    });

    expect(rec.statuses.N).toBe("low");
    expect(rec.statuses.P).toBe("low");
    expect(rec.statuses.K).toBe("low");
    expect(rec.perAcre.ureaKg).toBeGreaterThan(0);
    expect(rec.perAcre.dapKg).toBeGreaterThan(0);
    expect(rec.perAcre.mopKg).toBeGreaterThan(0);
    expect(rec.splitSchedule.length).toBeGreaterThanOrEqual(2);
    expect(rec.economics.moneySavedInr).toBeGreaterThanOrEqual(0);
  });

  it("warns against over-application and outputs 0 doses when NPK are in excess", () => {
    const rec = generateRecommendation({
      reading: {
        nitrogen: 740,
        phosphorus: 55,
        potassium: 460,
        ph: 6.9,
        moisture: 45,
        temperature: 23,
      },
      crop: wheat,
      thresholds,
      stage: "vegetative",
      areaAcres: 2,
    });

    expect(rec.statuses.N).toBe("excess");
    expect(rec.statuses.P).toBe("excess");
    expect(rec.statuses.K).toBe("excess");
    expect(rec.perAcre.ureaKg).toBe(0);
    expect(rec.perAcre.dapKg).toBe(0);
    expect(rec.perAcre.mopKg).toBe(0);
    expect(rec.warningsEn.length).toBeGreaterThanOrEqual(3);
  });

  it("recommends zero chemical fertilizer at harvest stage", () => {
    const rec = generateRecommendation({
      reading: {
        nitrogen: 190,
        phosphorus: 9,
        potassium: 100,
        ph: 6.8,
        moisture: 35,
        temperature: 24,
      },
      crop: wheat,
      thresholds,
      stage: "harvest",
      areaAcres: 1.5,
    });

    expect(rec.perAcre.ureaKg).toBe(0);
    expect(rec.perAcre.dapKg).toBe(0);
    expect(rec.perAcre.mopKg).toBe(0);
  });
});

describe("Sensor Anomaly Detection & 7-Day Forecast", () => {
  it("flags stuck sensors and sudden impossible jumps", () => {
    const stuckHistory = Array.from({ length: 3 }, () => ({
      nitrogen: 250,
      phosphorus: 15,
      potassium: 170,
      ph: 6.8,
      moisture: 40,
      temperature: 25,
    }));
    const stuckResult = detectSensorAnomaly(stuckHistory[0], stuckHistory);
    expect(stuckResult.hasAnomaly).toBe(true);

    const jumpResult = detectSensorAnomaly(
      { nitrogen: 520, phosphorus: 15, potassium: 170, ph: 6.8, moisture: 40, temperature: 25 },
      [{ nitrogen: 200, phosphorus: 15, potassium: 170, ph: 6.8, moisture: 40, temperature: 25 }]
    );
    expect(jumpResult.hasAnomaly).toBe(true);
  });

  it("forecasts 7 days of N, P, K and detects approaching threshold", () => {
    const declining = Array.from({ length: 10 }, (_, i) => ({
      nitrogen: 325 - i * 5,
      phosphorus: 16,
      potassium: 175 - i * 1,
      ph: 6.8,
      moisture: 42,
      temperature: 23,
      recordedAt: new Date(Date.now() - (10 - i) * 86400000),
    }));
    const forecasts = forecastNPK(declining, thresholds, 7);
    expect(forecasts).toHaveLength(3);
    const nForecast = forecasts.find((f) => f.nutrient === "N")!;
    expect(nForecast.points).toHaveLength(7);
    expect(nForecast.daysUntilLow).not.toBeNull();
  });
});

describe("22 Scheduled Indian Languages + English i18n", () => {
  it("supports all 22 Indian Scheduled Languages plus English with valid dictionaries", () => {
    const indian = SUPPORTED_LANGUAGES.filter((l) => l.scheduledIndian);
    expect(indian).toHaveLength(22);
    expect(SUPPORTED_LANGUAGES).toHaveLength(23);

    for (const lang of SUPPORTED_LANGUAGES) {
      const dict = getDictionary(lang.code);
      expect(dict.appName.length).toBeGreaterThan(0);
      expect(dict.nav.mySoil.length).toBeGreaterThan(0);
      expect(getSpeechLocale(lang.code)).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
    }
  });
});
