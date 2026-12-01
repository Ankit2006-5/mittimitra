import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCropsConfig, getThresholds } from "@/lib/config";
import { generateRecommendation } from "@/lib/recommender";
import { forecastNPK } from "@/lib/forecast";
import { detectSensorAnomaly } from "@/lib/anomaly";
import { getWeatherAdvisory } from "@/lib/weather";
import { simulateNextDayReading } from "@/lib/simulator";
import type { CropStage } from "@/lib/types";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { id } = await context.params;
  const field = await prisma.field.findFirst({
    where: { id, userId: user.id },
    include: { crop: true, devices: true },
  });

  if (!field) {
    return NextResponse.json({ error: "Field not found" }, { status: 404 });
  }

  const daysParam = Number(req.nextUrl.searchParams.get("days") || "90");
  const days = [7, 30, 90].includes(daysParam) ? daysParam : 90;

  const readingsDesc = await prisma.reading.findMany({
    where: { fieldId: field.id },
    orderBy: { recordedAt: "desc" },
    take: 90,
  });

  const readingsAsc = [...readingsDesc].reverse();
  const slicedAsc = readingsAsc.slice(-days);

  const latest = readingsDesc[0] ?? {
    nitrogen: 240,
    phosphorus: 14,
    potassium: 160,
    ph: 6.8,
    moisture: 40,
    temperature: 25,
    source: "simulated",
    anomalyFlag: false,
    anomalyNote: null,
    recordedAt: new Date(),
  };
  const previous = readingsDesc[1] ?? latest;

  const deltas = {
    N: Math.round((latest.nitrogen - previous.nitrogen) * 10) / 10,
    P: Math.round((latest.phosphorus - previous.phosphorus) * 10) / 10,
    K: Math.round((latest.potassium - previous.potassium) * 10) / 10,
    moisture: Math.round((latest.moisture - previous.moisture) * 10) / 10,
    temperature: Math.round((latest.temperature - previous.temperature) * 10) / 10,
    ph: Math.round((latest.ph - previous.ph) * 100) / 100,
  };

  const thresholds = getThresholds();
  const crops = getCropsConfig();
  const cropConfig = crops.find((c) => c.id === field.cropId) ?? crops[0];

  const recommendation = generateRecommendation({
    reading: latest,
    crop: cropConfig,
    thresholds,
    stage: (field.cropStage as CropStage) || "vegetative",
    areaAcres: field.areaAcres,
    usualPractice: {
      ureaKgPerAcre: field.usualUreaKgAcre,
      dapKgPerAcre: field.usualDapKgAcre,
      mopKgPerAcre: field.usualMopKgAcre,
    },
  });

  const forecasts = forecastNPK(readingsAsc, thresholds, 7);
  const anomaly = detectSensorAnomaly(latest, readingsDesc.slice(1));
  const weather = await getWeatherAdvisory(
    field.latitude,
    field.longitude,
    `${user.district}, ${user.state}`
  );

  // Daily "Aaj ka Salah" spoken summary combining soil + weather + crop stage
  const nForecast = forecasts.find((f) => f.nutrient === "N");
  const todayAdviceEn = [
    `Good morning! In your ${field.name} (${cropConfig.nameEn}, ${field.cropStage} stage), soil score is ${recommendation.healthScore}/100.`,
    recommendation.statuses.N === "low"
      ? `Nitrogen is LOW (${latest.nitrogen} kg/ha).`
      : `Nitrogen is ${recommendation.statuses.N.toUpperCase()} (${latest.nitrogen} kg/ha).`,
    weather.shouldDelayFertilizer
      ? weather.advisoryEn
      : recommendation.perAcre.ureaKg > 0
        ? `Apply ${recommendation.perAcre.ureaKg} kg Urea per acre in splits.`
        : "No Urea needed today.",
    nForecast?.daysUntilLow && nForecast.daysUntilLow > 0 && nForecast.daysUntilLow <= 7
      ? nForecast.messageEn
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const todayAdviceHi = [
    `नमस्ते किसान भाई! आपके ${field.name} (${cropConfig.nameHi}) का मिट्टी स्कोर ${recommendation.healthScore}/100 है।`,
    recommendation.statuses.N === "low"
      ? `नाइट्रोजन कम है (${latest.nitrogen} kg/ha)।`
      : `नाइट्रोजन ${latest.nitrogen} kg/ha पर है।`,
    weather.shouldDelayFertilizer
      ? weather.advisoryHi
      : recommendation.perAcre.ureaKg > 0
        ? `प्रति एकड़ ${recommendation.perAcre.ureaKg} किलो यूरिया किस्तों में डालें।`
        : "आज यूरिया डालने की जरूरत नहीं है।",
    nForecast?.daysUntilLow && nForecast.daysUntilLow > 0 && nForecast.daysUntilLow <= 7
      ? nForecast.messageHi
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return NextResponse.json({
    field,
    crop: cropConfig,
    thresholds,
    latest,
    deltas,
    readings: slicedAsc,
    recommendation,
    forecasts,
    anomaly,
    weather,
    todayAdvice: {
      en: todayAdviceEn,
      hi: todayAdviceHi,
    },
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { id } = await context.params;
  const field = await prisma.field.findFirst({ where: { id, userId: user.id } });
  if (!field) {
    return NextResponse.json({ error: "Field not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const updated = await prisma.field.update({
      where: { id: field.id },
      data: {
        name: typeof body.name === "string" ? body.name.slice(0, 60) : field.name,
        cropId: typeof body.cropId === "string" ? body.cropId : field.cropId,
        cropStage: typeof body.cropStage === "string" ? body.cropStage : field.cropStage,
        areaAcres:
          body.areaAcres !== undefined
            ? Math.max(0.1, Math.min(500, Number(body.areaAcres)))
            : field.areaAcres,
        usualUreaKgAcre:
          body.usualUreaKgAcre !== undefined
            ? Math.max(0, Number(body.usualUreaKgAcre))
            : field.usualUreaKgAcre,
        usualDapKgAcre:
          body.usualDapKgAcre !== undefined
            ? Math.max(0, Number(body.usualDapKgAcre))
            : field.usualDapKgAcre,
        usualMopKgAcre:
          body.usualMopKgAcre !== undefined
            ? Math.max(0, Number(body.usualMopKgAcre))
            : field.usualMopKgAcre,
      },
      include: { crop: true },
    });

    return NextResponse.json({ ok: true, field: updated });
  } catch (err) {
    console.error("Field PATCH error:", err);
    return NextResponse.json({ error: "Failed to update field" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { id } = await context.params;
  const field = await prisma.field.findFirst({ where: { id, userId: user.id } });
  if (!field) {
    return NextResponse.json({ error: "Field not found" }, { status: 404 });
  }

  const body = await req.json();
  if (body.action === "simulate_day" || body.action === "simulate_rain") {
    const latest = await prisma.reading.findFirst({
      where: { fieldId: field.id },
      orderBy: { recordedAt: "desc" },
    });
    const prev = latest ?? {
      nitrogen: 260,
      phosphorus: 15,
      potassium: 165,
      ph: 6.8,
      moisture: 42,
      temperature: 25,
    };
    const next = simulateNextDayReading(prev, {
      rain: body.action === "simulate_rain",
      seed: Date.now() % 100000,
    });

    const created = await prisma.reading.create({
      data: {
        fieldId: field.id,
        nitrogen: next.nitrogen,
        phosphorus: next.phosphorus,
        potassium: next.potassium,
        ph: next.ph,
        moisture: next.moisture,
        temperature: next.temperature,
        source: "simulated",
        recordedAt: new Date(),
      },
    });

    const thresholds = getThresholds();
    if (created.nitrogen < thresholds.nutrients.N.lowMax) {
      await prisma.alert.create({
        data: {
          userId: user.id,
          fieldId: field.id,
          type: "nutrient_low",
          severity: "critical",
          titleEn: `Nitrogen dropped low in ${field.name}`,
          titleHi: `${field.name} में नाइट्रोजन कम हो गया`,
          messageEn: `Nitrogen is now ${created.nitrogen} kg/ha. Check split Urea plan.`,
          messageHi: `नाइट्रोजन अब ${created.nitrogen} kg/ha है। यूरिया सलाह देखें।`,
        },
      });
    }

    return NextResponse.json({ ok: true, reading: created });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
