import fs from "node:fs";
import path from "node:path";
import type { CropConfig, ThresholdsConfig } from "./types";

const CONFIG_DIR = path.join(process.cwd(), "config");

export function getThresholds(): ThresholdsConfig {
  const filePath = path.join(CONFIG_DIR, "thresholds.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as ThresholdsConfig;
}

export function saveThresholds(next: ThresholdsConfig): void {
  const filePath = path.join(CONFIG_DIR, "thresholds.json");
  fs.writeFileSync(filePath, JSON.stringify(next, null, 2), "utf-8");
}

export function getCropsConfig(): CropConfig[] {
  const filePath = path.join(CONFIG_DIR, "crops.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as CropConfig[];
}

export function saveCropsConfig(crops: CropConfig[]): void {
  const filePath = path.join(CONFIG_DIR, "crops.json");
  fs.writeFileSync(filePath, JSON.stringify(crops, null, 2), "utf-8");
}
