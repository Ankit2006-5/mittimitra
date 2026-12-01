import fs from "node:fs";
import path from "node:path";
import defaultThresholds from "../../config/thresholds.json";
import defaultCrops from "../../config/crops.json";
import type { CropConfig, ThresholdsConfig } from "./types";

const CONFIG_DIR = path.join(process.cwd(), "config");
const TMP_CONFIG_DIR = "/tmp/mittimitra-config";

function readJsonIfExists<T>(filePath: string): T | null {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
    }
  } catch {
    // ignore read errors in read-only environments
  }
  return null;
}

export function getThresholds(): ThresholdsConfig {
  return (
    readJsonIfExists<ThresholdsConfig>(path.join(TMP_CONFIG_DIR, "thresholds.json")) ??
    readJsonIfExists<ThresholdsConfig>(path.join(CONFIG_DIR, "thresholds.json")) ??
    (defaultThresholds as ThresholdsConfig)
  );
}

export function saveThresholds(next: ThresholdsConfig): void {
  try {
    fs.writeFileSync(path.join(CONFIG_DIR, "thresholds.json"), JSON.stringify(next, null, 2), "utf-8");
  } catch {
    fs.mkdirSync(TMP_CONFIG_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(TMP_CONFIG_DIR, "thresholds.json"),
      JSON.stringify(next, null, 2),
      "utf-8"
    );
  }
}

export function getCropsConfig(): CropConfig[] {
  return (
    readJsonIfExists<CropConfig[]>(path.join(TMP_CONFIG_DIR, "crops.json")) ??
    readJsonIfExists<CropConfig[]>(path.join(CONFIG_DIR, "crops.json")) ??
    (defaultCrops as CropConfig[])
  );
}

export function saveCropsConfig(crops: CropConfig[]): void {
  try {
    fs.writeFileSync(path.join(CONFIG_DIR, "crops.json"), JSON.stringify(crops, null, 2), "utf-8");
  } catch {
    fs.mkdirSync(TMP_CONFIG_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(TMP_CONFIG_DIR, "crops.json"),
      JSON.stringify(crops, null, 2),
      "utf-8"
    );
  }
}
