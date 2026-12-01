import type { SoilReadingInput, ThresholdsConfig } from "./types";

export interface NutrientForecastPoint {
  dayOffset: number;
  dateLabel: string;
  predicted: number;
  lower: number;
  upper: number;
}

export interface NutrientForecast {
  nutrient: "N" | "P" | "K";
  current: number;
  trendSlopePerDay: number;
  daysUntilLow: number | null;
  confidence: "high" | "medium" | "low";
  confidencePct: number;
  points: NutrientForecastPoint[];
  messageEn: string;
  messageHi: string;
}

/**
 * Holt's Double Exponential Smoothing (level + trend) over recent readings.
 */
function holtLinearForecast(
  values: number[],
  horizon = 7,
  alpha = 0.45,
  beta = 0.25
): { forecast: number[]; slope: number; rmse: number } {
  if (values.length === 0) {
    return { forecast: Array(horizon).fill(0), slope: 0, rmse: 0 };
  }
  if (values.length === 1) {
    return { forecast: Array(horizon).fill(values[0]), slope: 0, rmse: 10 };
  }

  let level = values[0];
  let trend = values[1] - values[0];
  let sqErr = 0;

  for (let i = 1; i < values.length; i++) {
    const pred = level + trend;
    const err = values[i] - pred;
    sqErr += err * err;

    const prevLevel = level;
    level = alpha * values[i] + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
  }

  const rmse = Math.sqrt(sqErr / Math.max(1, values.length - 1));
  const clampedSlope = Math.max(-25, Math.min(25, trend));

  const forecast: number[] = [];
  for (let h = 1; h <= horizon; h++) {
    forecast.push(Math.max(0, Math.round((level + h * clampedSlope) * 10) / 10));
  }

  return { forecast, slope: Math.round(clampedSlope * 100) / 100, rmse };
}

export function forecastNPK(
  readingsAsc: SoilReadingInput[],
  thresholds: ThresholdsConfig,
  horizonDays = 7
): NutrientForecast[] {
  const recent = readingsAsc.slice(-21); // last 21 days for responsiveness
  const lastDate =
    recent.length > 0 && recent[recent.length - 1].recordedAt
      ? new Date(recent[recent.length - 1].recordedAt!)
      : new Date();

  const configs: Array<{
    key: "N" | "P" | "K";
    nameEn: string;
    nameHi: string;
    extract: (r: SoilReadingInput) => number;
    lowMax: number;
  }> = [
    {
      key: "N",
      nameEn: "Nitrogen",
      nameHi: "नाइट्रोजन",
      extract: (r) => r.nitrogen,
      lowMax: thresholds.nutrients.N.lowMax,
    },
    {
      key: "P",
      nameEn: "Phosphorus",
      nameHi: "फॉस्फोरस",
      extract: (r) => r.phosphorus,
      lowMax: thresholds.nutrients.P.lowMax,
    },
    {
      key: "K",
      nameEn: "Potassium",
      nameHi: "पोटाश",
      extract: (r) => r.potassium,
      lowMax: thresholds.nutrients.K.lowMax,
    },
  ];

  return configs.map((cfg) => {
    const vals = recent.map(cfg.extract);
    const current = vals.length > 0 ? vals[vals.length - 1] : 0;
    const { forecast, slope, rmse } = holtLinearForecast(vals, horizonDays);

    const points: NutrientForecastPoint[] = forecast.map((pred, idx) => {
      const d = new Date(lastDate.getTime() + (idx + 1) * 24 * 60 * 60 * 1000);
      const margin = Math.round(rmse * (1 + idx * 0.15) * 10) / 10;
      return {
        dayOffset: idx + 1,
        dateLabel: d.toISOString().slice(5, 10),
        predicted: pred,
        lower: Math.max(0, Math.round((pred - margin) * 10) / 10),
        upper: Math.round((pred + margin) * 10) / 10,
      };
    });

    // Estimate days until falling below safe lowMax
    let daysUntilLow: number | null = null;
    if (current < cfg.lowMax) {
      daysUntilLow = 0;
    } else if (slope < -0.1) {
      const est = Math.ceil((current - cfg.lowMax) / Math.abs(slope));
      if (est <= 30) daysUntilLow = est;
    }

    const relNoise = current > 0 ? rmse / current : 1;
    let confidence: "high" | "medium" | "low" = "medium";
    let confidencePct = 72;
    if (vals.length < 5) {
      confidence = "low";
      confidencePct = 45;
    } else if (relNoise < 0.06) {
      confidence = "high";
      confidencePct = 88;
    } else if (relNoise > 0.16) {
      confidence = "low";
      confidencePct = 55;
    }

    let messageEn = `${cfg.nameEn} looks stable over the next ${horizonDays} days.`;
    let messageHi = `अगले ${horizonDays} दिनों में ${cfg.nameHi} सामान्य रहने का अनुमान है।`;

    if (daysUntilLow === 0) {
      messageEn = `${cfg.nameEn} is already below safe level (${current} < ${cfg.lowMax}).`;
      messageHi = `${cfg.nameHi} पहले से कम स्तर पर है (${current} < ${cfg.lowMax})।`;
    } else if (daysUntilLow !== null && daysUntilLow <= 7) {
      messageEn = `${cfg.nameEn} may fall below safe level in ~${daysUntilLow} day(s).`;
      messageHi = `${cfg.nameHi} लगभग ${daysUntilLow} दिन में कम स्तर से नीचे जा सकता है।`;
    } else if (slope < -1) {
      messageEn = `${cfg.nameEn} is declining steadily (${slope}/day). Monitor closely.`;
      messageHi = `${cfg.nameHi} धीरे-धीरे घट रहा है (${slope}/दिन)। नज़र रखें।`;
    }

    return {
      nutrient: cfg.key,
      current,
      trendSlopePerDay: slope,
      daysUntilLow,
      confidence,
      confidencePct,
      points,
      messageEn,
      messageHi,
    };
  });
}
