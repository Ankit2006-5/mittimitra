import type { SoilReadingInput } from "./types";

export interface AnomalyCheckResult {
  hasAnomaly: boolean;
  reasonsEn: string[];
  reasonsHi: string[];
  severity: "none" | "warning" | "critical";
}

/**
 * Detects sensor glitches (impossible out-of-range values, sudden physical jumps,
 * stuck readings, or calibration drift) so the farmer is asked to re-check
 * rather than receiving wrong fertilizer doses.
 */
export function detectSensorAnomaly(
  candidate: SoilReadingInput,
  historyDesc: SoilReadingInput[]
): AnomalyCheckResult {
  const reasonsEn: string[] = [];
  const reasonsHi: string[] = [];
  let severity: "none" | "warning" | "critical" = "none";

  // 1. Out-of-physical-bounds checks
  if (candidate.nitrogen < 0 || candidate.nitrogen > 1000) {
    reasonsEn.push(`Nitrogen (${candidate.nitrogen}) is outside realistic soil bounds (0–1000 kg/ha).`);
    reasonsHi.push(`नाइट्रोजन मान (${candidate.nitrogen}) सामान्य सीमा (0–1000) से बाहर है।`);
    severity = "critical";
  }
  if (candidate.phosphorus < 0 || candidate.phosphorus > 200) {
    reasonsEn.push(`Phosphorus (${candidate.phosphorus}) is outside realistic soil bounds (0–200 kg/ha).`);
    reasonsHi.push(`फॉस्फोरस मान (${candidate.phosphorus}) सामान्य सीमा (0–200) से बाहर है।`);
    severity = "critical";
  }
  if (candidate.potassium < 0 || candidate.potassium > 1000) {
    reasonsEn.push(`Potassium (${candidate.potassium}) is outside realistic soil bounds (0–1000 kg/ha).`);
    reasonsHi.push(`पोटाश मान (${candidate.potassium}) सामान्य सीमा (0–1000) से बाहर है।`);
    severity = "critical";
  }
  if (candidate.ph < 3.0 || candidate.ph > 10.5) {
    reasonsEn.push(`pH (${candidate.ph}) looks like a probe error (expected 3.0–10.5).`);
    reasonsHi.push(`pH मान (${candidate.ph}) सेंसर की गड़बड़ी लग रहा है (3.0–10.5 होना चाहिए)।`);
    severity = "critical";
  }
  if (candidate.moisture < 0 || candidate.moisture > 100) {
    reasonsEn.push(`Moisture (${candidate.moisture}%) must be between 0% and 100%.`);
    reasonsHi.push(`नमी (${candidate.moisture}%) 0% से 100% के बीच होनी चाहिए।`);
    severity = "critical";
  }

  // 2. Sudden impossible single-reading jump vs latest reading
  if (historyDesc.length > 0) {
    const prev = historyDesc[0];
    const dn = Math.abs(candidate.nitrogen - prev.nitrogen);
    const dp = Math.abs(candidate.phosphorus - prev.phosphorus);
    const dk = Math.abs(candidate.potassium - prev.potassium);

    if (dn > 200) {
      reasonsEn.push(
        `Sudden Nitrogen jump (${prev.nitrogen} → ${candidate.nitrogen}). Could be sensor drift or wet probe.`
      );
      reasonsHi.push(
        `नाइट्रोजन में अचानक बहुत बड़ा बदलाव (${prev.nitrogen} → ${candidate.nitrogen})। सेंसर की जांच करें।`
      );
      severity = severity === "critical" ? "critical" : "warning";
    }
    if (dp > 18) {
      reasonsEn.push(
        `Phosphorus is normally very stable, but jumped (${prev.phosphorus} → ${candidate.phosphorus}). Please re-test.`
      );
      reasonsHi.push(
        `फॉस्फोरस आमतौर पर स्थिर रहता है, पर अचानक बदला (${prev.phosphorus} → ${candidate.phosphorus})। दोबारा जांचें।`
      );
      severity = severity === "critical" ? "critical" : "warning";
    }
    if (dk > 130) {
      reasonsEn.push(
        `Sudden Potassium jump (${prev.potassium} → ${candidate.potassium}). Please clean probe and re-check.`
      );
      reasonsHi.push(
        `पोटाश में अचानक बड़ा बदलाव (${prev.potassium} → ${candidate.potassium})। सेंसर साफ करके फिर जांचें।`
      );
      severity = severity === "critical" ? "critical" : "warning";
    }
  }

  // 3. Stuck sensor check (3 previous readings identical to candidate)
  if (historyDesc.length >= 3) {
    const last3 = historyDesc.slice(0, 3);
    const allIdentical = last3.every(
      (r) =>
        r.nitrogen === candidate.nitrogen &&
        r.phosphorus === candidate.phosphorus &&
        r.potassium === candidate.potassium
    );
    if (allIdentical) {
      reasonsEn.push(
        "Sensor values have been 100% identical for 4 readings. Probe may be stuck or disconnected."
      );
      reasonsHi.push(
        "सेंसर के मान लगातार 4 बार बिल्कुल एक जैसे आए हैं। सेंसर अटका या ढीला हो सकता है।"
      );
      severity = severity === "critical" ? "critical" : "warning";
    }
  }

  return {
    hasAnomaly: reasonsEn.length > 0,
    reasonsEn,
    reasonsHi,
    severity,
  };
}
