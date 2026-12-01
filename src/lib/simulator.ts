import type { SoilReadingInput } from "./types";

/**
 * Deterministic-capable PRNG (Mulberry32) so tests and demo seeds are reproducible.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export interface SimulatorOptions {
  days?: number;
  seed?: number;
  startDate?: Date;
  initial?: Partial<SoilReadingInput>;
  rainEvents?: boolean;
}

/**
 * Simulates daily soil NPK + moisture + temperature + pH readings aligned with
 * VGU TDP 2026 research findings:
 * - Nitrogen (N): highest day-to-day variance (fast plant uptake + rain/irrigation leaching + noise)
 * - Potassium (K): moderate variance (gradual depletion + occasional mineral release)
 * - Phosphorus (P): lowest variance (very stable, low mobility, tiny gradual dips)
 */
export function generateSimulatedReadings(options: SimulatorOptions = {}): SoilReadingInput[] {
  const days = options.days ?? 90;
  const rng = createSeededRng(options.seed ?? 2026);
  const rainEvents = options.rainEvents ?? true;

  const endDate = options.startDate ? new Date(options.startDate) : new Date();
  endDate.setHours(8, 0, 0, 0);

  let n = options.initial?.nitrogen ?? 295;
  let p = options.initial?.phosphorus ?? 16.5;
  let k = options.initial?.potassium ?? 175;
  let ph = options.initial?.ph ?? 6.9;
  let moisture = options.initial?.moisture ?? 42;
  let temperature = options.initial?.temperature ?? 24;

  const series: SoilReadingInput[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const dayIndex = days - 1 - i;
    const date = new Date(endDate.getTime() - i * 24 * 60 * 60 * 1000);
    const seasonalWave = Math.sin((dayIndex / 90) * Math.PI * 2);

    // Occasional rain/irrigation event (~14% chance)
    const isRainOrIrrigation = rainEvents && rng() < 0.14;
    // Occasional farmer urea/basal top-up in earlier days so history shows realistic cycles
    const isTopDress = dayIndex > 10 && dayIndex % 32 === 0;

    // Moisture & temperature respond to rain + seasonal drift
    if (isRainOrIrrigation) {
      moisture = clamp(moisture + 16 + rng() * 10, 15, 82);
      temperature = clamp(temperature - 2.2 + gaussian(rng) * 0.8, 10, 42);
    } else {
      moisture = clamp(moisture - 2.6 + gaussian(rng) * 1.4, 15, 80);
      temperature = clamp(24 + seasonalWave * 4.5 + gaussian(rng) * 1.2, 10, 42);
    }

    // NITROGEN (high daily variance: uptake + leaching after rain + top-dress spikes + noise)
    const nUptake = 2.8 + rng() * 2.2;
    const nLeach = isRainOrIrrigation ? 18 + rng() * 14 : 0;
    const nNoise = gaussian(rng) * 7.5;
    n = n - nUptake - nLeach + nNoise;
    if (isTopDress) {
      n += 52 + rng() * 15;
    }
    n = clamp(Math.round(n * 10) / 10, 90, 620);

    // POTASSIUM (moderate variance: slight uptake + occasional mineral rise + moderate noise)
    const kUptake = 0.6 + rng() * 0.7;
    const kOccasionalRise = rng() < 0.12 ? 7 + rng() * 6 : 0;
    const kNoise = gaussian(rng) * 3.0;
    k = clamp(Math.round((k - kUptake + kOccasionalRise + kNoise) * 10) / 10, 55, 360);

    // PHOSPHORUS (very stable, low mobility: tiny dip + tiny noise)
    const pDip = 0.04 + rng() * 0.05;
    const pNoise = gaussian(rng) * 0.25;
    p = clamp(Math.round((p - pDip + pNoise) * 10) / 10, 4, 48);

    // pH changes very slowly
    ph = clamp(Math.round((ph + gaussian(rng) * 0.03) * 100) / 100, 5.2, 8.6);

    series.push({
      nitrogen: n,
      phosphorus: p,
      potassium: k,
      ph,
      moisture: Math.round(moisture * 10) / 10,
      temperature: Math.round(temperature * 10) / 10,
      recordedAt: date,
    });
  }

  return series;
}

/**
 * Generates the next single day reading from the previous reading,
 * optionally simulating a heavy rain / irrigation event.
 */
export function simulateNextDayReading(
  previous: SoilReadingInput,
  options: { rain?: boolean; seed?: number } = {}
): SoilReadingInput {
  const rng = createSeededRng(options.seed ?? Date.now() % 100000);
  const rain = options.rain ?? rng() < 0.15;

  const moisture = clamp(
    previous.moisture + (rain ? 18 + rng() * 8 : -3.0 + gaussian(rng) * 1.2),
    15,
    82
  );
  const temperature = clamp(
    previous.temperature + (rain ? -2.0 : 0.3) + gaussian(rng) * 0.9,
    10,
    42
  );
  const nitrogen = clamp(
    previous.nitrogen - (3.2 + rng() * 2.0) - (rain ? 20 + rng() * 12 : 0) + gaussian(rng) * 6.5,
    80,
    650
  );
  const potassium = clamp(
    previous.potassium - (0.6 + rng() * 0.8) + (rng() < 0.15 ? 6 : 0) + gaussian(rng) * 2.8,
    50,
    380
  );
  const phosphorus = clamp(
    previous.phosphorus - (0.04 + rng() * 0.04) + gaussian(rng) * 0.22,
    4,
    50
  );
  const ph = clamp(previous.ph + gaussian(rng) * 0.02, 5.2, 8.6);

  return {
    nitrogen: Math.round(nitrogen * 10) / 10,
    phosphorus: Math.round(phosphorus * 10) / 10,
    potassium: Math.round(potassium * 10) / 10,
    ph: Math.round(ph * 100) / 100,
    moisture: Math.round(moisture * 10) / 10,
    temperature: Math.round(temperature * 10) / 10,
    recordedAt: new Date(),
  };
}
