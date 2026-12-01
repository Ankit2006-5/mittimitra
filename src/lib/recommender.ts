import type {
  CropConfig,
  CropStage,
  NutrientStatus,
  RecommendationOutput,
  SoilReadingInput,
  ThresholdsConfig,
} from "./types";

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function classifyNutrient(
  value: number,
  bounds: { lowMax: number; mediumMax: number; excessMin: number }
): NutrientStatus {
  if (value < bounds.lowMax) return "low";
  if (value <= bounds.mediumMax) return "medium";
  if (value >= bounds.excessMin) return "excess";
  return "high";
}

export function computeHealthScore(
  reading: SoilReadingInput,
  crop: CropConfig,
  thresholds: ThresholdsConfig
): number {
  let score = 100;

  const nStatus = classifyNutrient(reading.nitrogen, thresholds.nutrients.N);
  const pStatus = classifyNutrient(reading.phosphorus, thresholds.nutrients.P);
  const kStatus = classifyNutrient(reading.potassium, thresholds.nutrients.K);

  if (nStatus === "low") score -= 22;
  else if (nStatus === "excess") score -= 14;
  else if (nStatus === "medium" && reading.nitrogen < crop.targetN * 0.85) score -= 7;

  if (pStatus === "low") score -= 18;
  else if (pStatus === "excess") score -= 10;

  if (kStatus === "low") score -= 16;
  else if (kStatus === "excess") score -= 10;

  if (reading.ph < crop.optimalPhMin || reading.ph > crop.optimalPhMax) {
    score -= 12;
  }
  if (
    reading.moisture < crop.optimalMoistureMin ||
    reading.moisture > crop.optimalMoistureMax
  ) {
    score -= 12;
  }
  if (
    reading.temperature < crop.optimalTempMin ||
    reading.temperature > crop.optimalTempMax
  ) {
    score -= 8;
  }

  return Math.max(10, Math.min(100, Math.round(score)));
}

export interface RecommendParams {
  reading: SoilReadingInput;
  crop: CropConfig;
  thresholds: ThresholdsConfig;
  stage: CropStage;
  areaAcres: number;
  usualPractice?: {
    ureaKgPerAcre: number;
    dapKgPerAcre: number;
    mopKgPerAcre: number;
  };
}

/**
 * Deterministic, explainable fertilizer engine using ICAR / Soil Health Card
 * thresholds, crop targets, and growth-stage multipliers.
 */
export function generateRecommendation(params: RecommendParams): RecommendationOutput {
  const { reading, crop, thresholds, stage } = params;
  const areaAcres = Math.max(0.1, params.areaAcres || 1);

  const nStatus = classifyNutrient(reading.nitrogen, thresholds.nutrients.N);
  const pStatus = classifyNutrient(reading.phosphorus, thresholds.nutrients.P);
  const kStatus = classifyNutrient(reading.potassium, thresholds.nutrients.K);

  const phStatus =
    reading.ph <= thresholds.environment.pH.acidicMax
      ? "acidic"
      : reading.ph > thresholds.environment.pH.optimalMax
        ? "alkaline"
        : "optimal";

  const moistureStatus =
    reading.moisture <= thresholds.environment.moisture.lowMax
      ? "low"
      : reading.moisture >= thresholds.environment.moisture.highMin
        ? "high"
        : "optimal";

  const tempStatus =
    reading.temperature <= thresholds.environment.temperature.lowMax
      ? "low"
      : reading.temperature >= thresholds.environment.temperature.highMin
        ? "high"
        : "optimal";

  // Nutrient adjustment factor based on soil level vs crop target
  const factorFor = (val: number, target: number, status: NutrientStatus): number => {
    if (status === "excess") return 0;
    if (status === "high") return 0.25;
    if (status === "low") {
      const deficitRatio = Math.min(1.4, Math.max(1.0, target / Math.max(val, 1) * 0.72));
      return deficitRatio;
    }
    // medium
    return val < target ? 0.85 : 0.65;
  };

  // Growth stage scaling: N is split across sowing/vegetative/flowering; P & K mostly basal
  const stageScale = {
    sowing: { N: 0.4, P: 1.0, K: 0.8 },
    vegetative: { N: 0.45, P: 0.2, K: 0.25 },
    flowering: { N: 0.2, P: 0.0, K: 0.2 },
    harvest: { N: 0.0, P: 0.0, K: 0.0 },
  }[stage];

  const needN =
    crop.recommendedDoseKgPerAcre.N *
    factorFor(reading.nitrogen, crop.targetN, nStatus) *
    stageScale.N;
  const needP2O5 =
    crop.recommendedDoseKgPerAcre.P2O5 *
    factorFor(reading.phosphorus, crop.targetP, pStatus) *
    stageScale.P;
  const needK2O =
    crop.recommendedDoseKgPerAcre.K2O *
    factorFor(reading.potassium, crop.targetK, kStatus) *
    stageScale.K;

  // Convert nutrient demand (kg/acre) to commercial fertilizer products:
  // Use DAP first for P2O5 (which also supplies 18% N), then Urea for remaining N, MOP for K2O.
  const dapKgPerAcre =
    needP2O5 > 1 ? round1(needP2O5 / thresholds.fertilizers.dap.pPct) : 0;
  const nFromDap = dapKgPerAcre * thresholds.fertilizers.dap.nPct;
  const remainingN = Math.max(0, needN - nFromDap);
  const ureaKgPerAcre =
    remainingN > 1 ? round1(remainingN / thresholds.fertilizers.urea.nPct) : 0;
  const mopKgPerAcre =
    needK2O > 1 ? round1(needK2O / thresholds.fertilizers.mop.kPct) : 0;
  const sspKgPerAcre =
    needP2O5 > 1 ? round1(needP2O5 / thresholds.fertilizers.ssp.pPct) : 0;

  const totalUreaKg = round1(ureaKgPerAcre * areaAcres);
  const totalDapKg = round1(dapKgPerAcre * areaAcres);
  const totalMopKg = round1(mopKgPerAcre * areaAcres);
  const totalSspKg = round1(sspKgPerAcre * areaAcres);

  const ureaBags = round1(totalUreaKg / thresholds.fertilizers.urea.bagKg);
  const dapBags = round1(totalDapKg / thresholds.fertilizers.dap.bagKg);
  const mopBags = round1(totalMopKg / thresholds.fertilizers.mop.bagKg);
  const sspBags = round1(totalSspKg / thresholds.fertilizers.ssp.bagKg);

  // Split doses (research insight: N leaches fast -> smaller frequent splits!)
  const splitSchedule: RecommendationOutput["splitSchedule"] = [];
  if (stage === "harvest") {
    splitSchedule.push({
      timingEn: "Harvest stage: Do not apply chemical fertilizer now.",
      timingHi: "कटाई की अवस्था: अभी कोई रासायनिक खाद न डालें।",
      ureaKgPerAcre: 0,
      dapKgPerAcre: 0,
      mopKgPerAcre: 0,
    });
  } else {
    if (dapKgPerAcre > 0 || mopKgPerAcre > 0 || ureaKgPerAcre > 0) {
      const firstUrea = round1(ureaKgPerAcre * 0.5);
      const secondUrea = round1(ureaKgPerAcre - firstUrea);

      splitSchedule.push({
        timingEn:
          stage === "sowing"
            ? "Dose 1 — Today / At Sowing (Basal)"
            : "Dose 1 — Apply today (after checking no rain)",
        timingHi:
          stage === "sowing"
            ? "पहली खुराक — आज / बुवाई के समय"
            : "पहली खुराक — आज डालें (बारिश न हो तो)",
        ureaKgPerAcre: firstUrea,
        dapKgPerAcre,
        mopKgPerAcre,
      });

      if (secondUrea >= 2) {
        splitSchedule.push({
          timingEn: "Dose 2 — After 15–20 days (avoid Nitrogen leaching)",
          timingHi: "दूसरी खुराक — 15–20 दिन बाद (नाइट्रोजन बहने से बचाने के लिए)",
          ureaKgPerAcre: secondUrea,
          dapKgPerAcre: 0,
          mopKgPerAcre: 0,
        });
      }
    }
  }

  // Warnings against over-application and soil/moisture issues
  const warningsEn: string[] = [];
  const warningsHi: string[] = [];

  if (nStatus === "high" || nStatus === "excess") {
    warningsEn.push(
      `Nitrogen is already ${nStatus.toUpperCase()} (${reading.nitrogen} kg/ha). Do NOT add extra Urea — excess Nitrogen burns leaves and wastes money.`
    );
    warningsHi.push(
      `नाइट्रोजन पहले से पर्याप्त/ज्यादा है (${reading.nitrogen} kg/ha)। अभी अतिरिक्त यूरिया न डालें — ज्यादा यूरिया से फसल जल सकती है और पैसा बर्बाद होता है।`
    );
  }
  if (pStatus === "high" || pStatus === "excess") {
    warningsEn.push(
      `Phosphorus is ${pStatus.toUpperCase()} (${reading.phosphorus} kg/ha). Skip DAP/SSP to prevent soil lockup.`
    );
    warningsHi.push(
      `फॉस्फोरस पर्याप्त/ज्यादा है (${reading.phosphorus} kg/ha)। अभी डी.ए.पी. (DAP) न डालें।`
    );
  }
  if (kStatus === "high" || kStatus === "excess") {
    warningsEn.push(
      `Potassium is ${kStatus.toUpperCase()} (${reading.potassium} kg/ha). Skip Potash (MOP).`
    );
    warningsHi.push(
      `पोटाश पर्याप्त/ज्यादा है (${reading.potassium} kg/ha)। अभी पोटाश (MOP) न डालें।`
    );
  }
  if (moistureStatus === "low") {
    warningsEn.push(
      `Soil moisture is LOW (${reading.moisture}%). Irrigate lightly before applying Urea so roots can absorb it.`
    );
    warningsHi.push(
      `मिट्टी में नमी कम है (${reading.moisture}%)। यूरिया डालने से पहले हल्की सिंचाई जरूर करें।`
    );
  } else if (moistureStatus === "high") {
    warningsEn.push(
      `Soil is very wet (${reading.moisture}%). Wait 1–2 days before applying Nitrogen to prevent runoff.`
    );
    warningsHi.push(
      `मिट्टी में नमी बहुत ज्यादा है (${reading.moisture}%)। खाद बहने से रोकने के लिए 1–2 दिन रुककर यूरिया डालें।`
    );
  }
  if (phStatus === "acidic") {
    warningsEn.push(`Soil pH is acidic (${reading.ph}). Consider agricultural lime after KVK check.`);
    warningsHi.push(`मिट्टी अम्लीय है (pH ${reading.ph})। कृषि विज्ञान केंद्र की सलाह से चूना उपयोग करें।`);
  } else if (phStatus === "alkaline") {
    warningsEn.push(`Soil pH is alkaline (${reading.ph}). Add organic compost or gypsum if advised.`);
    warningsHi.push(`मिट्टी क्षारीय है (pH ${reading.ph})। गोबर/केंचुआ खाद या जिप्सम का उपयोग लाभकारी होगा।`);
  }

  // Cost & yield comparison vs usual farmer practice
  const usual = params.usualPractice ?? {
    ureaKgPerAcre: 65,
    dapKgPerAcre: 35,
    mopKgPerAcre: 20,
  };

  const pricePerKgUrea =
    thresholds.fertilizers.urea.pricePerBagInr / thresholds.fertilizers.urea.bagKg;
  const pricePerKgDap =
    thresholds.fertilizers.dap.pricePerBagInr / thresholds.fertilizers.dap.bagKg;
  const pricePerKgMop =
    thresholds.fertilizers.mop.pricePerBagInr / thresholds.fertilizers.mop.bagKg;

  const recommendedCostInr = Math.round(
    (ureaKgPerAcre * pricePerKgUrea +
      dapKgPerAcre * pricePerKgDap +
      mopKgPerAcre * pricePerKgMop) *
      areaAcres
  );
  const usualCostInr = Math.round(
    (usual.ureaKgPerAcre * pricePerKgUrea +
      usual.dapKgPerAcre * pricePerKgDap +
      usual.mopKgPerAcre * pricePerKgMop) *
      areaAcres
  );
  const moneySavedInr = Math.max(0, usualCostInr - recommendedCostInr);

  // Balanced NPK boosts yield ~8-15% when correcting low/imbalanced nutrients
  const deficienciesFixed = [nStatus, pStatus, kStatus].filter((s) => s === "low").length;
  const excessesAvoided = [nStatus, pStatus, kStatus].filter(
    (s) => s === "high" || s === "excess"
  ).length;
  const estimatedYieldGainPct =
    stage === "harvest" ? 0 : Math.min(18, 5 + deficienciesFixed * 4 + excessesAvoided * 2);
  const estimatedExtraIncomeInr = Math.round(
    crop.baselineYieldKgPerAcre *
      areaAcres *
      (estimatedYieldGainPct / 100) *
      crop.cropPricePerKgInr
  );

  // Build plain-language summaries
  const partsEn: string[] = [];
  const partsHi: string[] = [];

  if (ureaKgPerAcre > 0) {
    partsEn.push(`Apply ${ureaKgPerAcre} kg Urea/acre (${ureaBags} bags total) in 2 split doses`);
    partsHi.push(`प्रति एकड़ ${ureaKgPerAcre} किलो यूरिया (कुल ${ureaBags} बोरी) 2 बार में डालें`);
  }
  if (dapKgPerAcre > 0) {
    partsEn.push(`Apply ${dapKgPerAcre} kg DAP/acre (${dapBags} bags total)`);
    partsHi.push(`प्रति एकड़ ${dapKgPerAcre} किलो डी.ए.पी. (कुल ${dapBags} बोरी) डालें`);
  }
  if (mopKgPerAcre > 0) {
    partsEn.push(`Apply ${mopKgPerAcre} kg Potash (MOP)/acre (${mopBags} bags total)`);
    partsHi.push(`प्रति एकड़ ${mopKgPerAcre} किलो पोटाश (कुल ${mopBags} बोरी) डालें`);
  }

  const summaryEn =
    partsEn.length > 0
      ? `For ${areaAcres} acre(s) of ${crop.nameEn}: ${partsEn.join("; ")}.`
      : `Your ${crop.nameEn} soil already has enough NPK right now — no chemical fertilizer needed today!`;

  const summaryHi =
    partsHi.length > 0
      ? `${areaAcres} एकड़ ${crop.nameHi} के लिए: ${partsHi.join("; ")}।`
      : `आपकी ${crop.nameHi} की मिट्टी में अभी पर्याप्त पोषक तत्व हैं — आज कोई रासायनिक खाद न डालें!`;

  const organicOptions = Object.values(thresholds.organics).map((org) => ({
    nameEn: org.nameEn,
    nameHi: org.nameHi,
    kgPerAcre: org.kgPerAcre,
    totalKg: Math.round(org.kgPerAcre * areaAcres),
    costInr: Math.round(org.costPerAcreInr * areaAcres),
  }));

  return {
    statuses: {
      N: nStatus,
      P: pStatus,
      K: kStatus,
      pH: phStatus,
      moisture: moistureStatus,
      temperature: tempStatus,
    },
    healthScore: computeHealthScore(reading, crop, thresholds),
    perAcre: {
      ureaKg: ureaKgPerAcre,
      dapKg: dapKgPerAcre,
      sspKg: sspKgPerAcre,
      mopKg: mopKgPerAcre,
    },
    totalForField: {
      areaAcres,
      ureaKg: totalUreaKg,
      ureaBags,
      dapKg: totalDapKg,
      dapBags,
      sspKg: totalSspKg,
      sspBags,
      mopKg: totalMopKg,
      mopBags,
    },
    splitSchedule,
    organicOptions,
    warningsEn,
    warningsHi,
    summaryEn,
    summaryHi,
    economics: {
      recommendedCostInr,
      usualCostInr,
      moneySavedInr,
      estimatedYieldGainPct,
      estimatedExtraIncomeInr,
    },
    verificationNote: thresholds.note,
  };
}
