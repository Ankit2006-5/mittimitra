export type LanguageCode = "hi" | "en" | string;

export type CropStage = "sowing" | "vegetative" | "flowering" | "harvest";

export type NutrientStatus = "low" | "medium" | "high" | "excess";

export interface ThresholdNutrient {
  unit: string;
  lowMax: number;
  mediumMax: number;
  excessMin: number;
  checkIntervalDays: number;
  checkLabelEn: string;
  checkLabelHi: string;
}

export interface ThresholdsConfig {
  note: string;
  nutrients: {
    N: ThresholdNutrient;
    P: ThresholdNutrient;
    K: ThresholdNutrient;
  };
  environment: {
    pH: { acidicMax: number; optimalMax: number; alkalineMin: number };
    moisture: { unit: string; lowMax: number; optimalMax: number; highMin: number };
    temperature: { unit: string; lowMax: number; optimalMax: number; highMin: number };
  };
  fertilizers: {
    urea: FertilizerProduct;
    dap: FertilizerProduct;
    ssp: FertilizerProduct;
    mop: FertilizerProduct;
  };
  organics: {
    vermicompost: OrganicOption;
    farmyardManure: OrganicOption;
    greenManure: OrganicOption;
  };
}

export interface FertilizerProduct {
  nameEn: string;
  nameHi: string;
  bagKg: number;
  pricePerBagInr: number;
  nPct: number;
  pPct: number;
  kPct: number;
}

export interface OrganicOption {
  nameEn: string;
  nameHi: string;
  kgPerAcre: number;
  costPerAcreInr: number;
}

export interface CropConfig {
  id: string;
  nameEn: string;
  nameHi: string;
  icon: string;
  season: string;
  targetN: number;
  targetP: number;
  targetK: number;
  optimalPhMin: number;
  optimalPhMax: number;
  optimalMoistureMin: number;
  optimalMoistureMax: number;
  optimalTempMin: number;
  optimalTempMax: number;
  recommendedDoseKgPerAcre: {
    N: number;
    P2O5: number;
    K2O: number;
  };
  baselineYieldKgPerAcre: number;
  cropPricePerKgInr: number;
}

export interface SoilReadingInput {
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  moisture: number;
  temperature: number;
  recordedAt?: Date | string;
}

export interface RecommendationOutput {
  statuses: {
    N: NutrientStatus;
    P: NutrientStatus;
    K: NutrientStatus;
    pH: "acidic" | "optimal" | "alkaline";
    moisture: "low" | "optimal" | "high";
    temperature: "low" | "optimal" | "high";
  };
  healthScore: number;
  perAcre: {
    ureaKg: number;
    dapKg: number;
    sspKg: number;
    mopKg: number;
  };
  totalForField: {
    areaAcres: number;
    ureaKg: number;
    ureaBags: number;
    dapKg: number;
    dapBags: number;
    sspKg: number;
    sspBags: number;
    mopKg: number;
    mopBags: number;
  };
  splitSchedule: Array<{
    timingEn: string;
    timingHi: string;
    ureaKgPerAcre: number;
    dapKgPerAcre: number;
    mopKgPerAcre: number;
  }>;
  organicOptions: Array<{
    nameEn: string;
    nameHi: string;
    kgPerAcre: number;
    totalKg: number;
    costInr: number;
  }>;
  warningsEn: string[];
  warningsHi: string[];
  summaryEn: string;
  summaryHi: string;
  economics: {
    recommendedCostInr: number;
    usualCostInr: number;
    moneySavedInr: number;
    estimatedYieldGainPct: number;
    estimatedExtraIncomeInr: number;
  };
  verificationNote: string;
}
