import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rateLimit";
import { getCropsConfig, getThresholds } from "@/lib/config";
import { generateRecommendation } from "@/lib/recommender";
import { getWeatherAdvisory } from "@/lib/weather";
import { callGemini, hasGeminiKey } from "@/lib/gemini";
import { getLanguageInfo } from "@/i18n";
import type { CropStage } from "@/lib/types";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const rl = checkRateLimit(`ai_chat:${user.id}`, 20, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many questions right now. Please wait a few seconds." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const question = String(body.question || "").trim().slice(0, 500);
    const langCode = typeof body.language === "string" ? body.language : "hi";
    const langInfo = getLanguageInfo(langCode);
    const lang = langCode === "en" ? "en" : "hi";
    const fieldId = String(body.fieldId || user.fields[0]?.id || "");

    if (!question) {
      return NextResponse.json({ error: "Question cannot be empty." }, { status: 400 });
    }

    const field = await prisma.field.findFirst({
      where: { id: fieldId, userId: user.id },
      include: { crop: true },
    });
    if (!field) {
      return NextResponse.json({ error: "Field not found" }, { status: 404 });
    }

    const latest = await prisma.reading.findFirst({
      where: { fieldId: field.id },
      orderBy: { recordedAt: "desc" },
    });
    const reading = latest ?? {
      nitrogen: 210,
      phosphorus: 15,
      potassium: 165,
      ph: 6.8,
      moisture: 40,
      temperature: 25,
    };

    const thresholds = getThresholds();
    const crops = getCropsConfig();
    const crop = crops.find((c) => c.id === field.cropId) ?? crops[0];
    const rec = generateRecommendation({
      reading,
      crop,
      thresholds,
      stage: (field.cropStage as CropStage) || "vegetative",
      areaAcres: field.areaAcres,
      usualPractice: {
        ureaKgPerAcre: field.usualUreaKgAcre,
        dapKgPerAcre: field.usualDapKgAcre,
        mopKgPerAcre: field.usualMopKgAcre,
      },
    });
    const weather = await getWeatherAdvisory(
      field.latitude,
      field.longitude,
      `${user.district}, ${user.state}`
    );

    const groundedContext = {
      farmerName: user.name,
      district: user.district,
      fieldName: field.name,
      areaAcres: field.areaAcres,
      crop: lang === "hi" ? crop.nameHi : crop.nameEn,
      cropStage: field.cropStage,
      latestReadings: {
        nitrogenKgHa: reading.nitrogen,
        nitrogenStatus: rec.statuses.N,
        phosphorusKgHa: reading.phosphorus,
        phosphorusStatus: rec.statuses.P,
        potassiumKgHa: reading.potassium,
        potassiumStatus: rec.statuses.K,
        ph: reading.ph,
        moisturePct: reading.moisture,
        temperatureC: reading.temperature,
      },
      ruleEngineDosesPerAcre: rec.perAcre,
      totalBagsForField: rec.totalForField,
      weatherDelayFertilizer: weather.shouldDelayFertilizer,
      weatherNote: lang === "hi" ? weather.advisoryHi : weather.advisoryEn,
      moneySavedInr: rec.economics.moneySavedInr,
    };

    let answerText: string | null = null;
    let mode: "gemini" | "fallback" = "fallback";

    if (hasGeminiKey()) {
      const systemInstruction = `You are "Kisan Sahayak", a friendly Indian agricultural soil assistant for low-literacy farmers.
Reply ONLY in ${langInfo.englishName} (${langInfo.label}) using simple, everyday words in 3-4 short sentences.
RULES:
1. ALWAYS cite the farmer's exact soil numbers from the JSON context (e.g., "Because your Nitrogen is ${reading.nitrogen} kg/ha, which is ${rec.statuses.N}...").
2. NEVER invent fertilizer quantities — ONLY use the exact numbers from ruleEngineDosesPerAcre (${rec.perAcre.ureaKg} kg Urea/acre, ${rec.perAcre.dapKg} kg DAP/acre, ${rec.perAcre.mopKg} kg Potash/acre).
3. If the question is about pesticides, plant diseases, insects, or chemical mixing, give safe general hygiene guidance and explicitly tell the farmer to consult their nearest Krishi Vigyan Kendra (KVK) or agriculture officer. Never give dangerous chemical mixing recipes.
4. Keep words super simple, no chemistry jargon.`;

      answerText = await callGemini({
        systemInstruction,
        prompt: `Farmer Context:\n${JSON.stringify(groundedContext, null, 2)}\n\nFarmer Question: ${question}`,
      });
      if (answerText) mode = "gemini";
    }

    if (!answerText) {
      answerText = buildDeterministicChatReply(question, lang, reading, rec, weather, crop);
    }

    const disclaimer =
      lang === "hi"
        ? "नोट: यह सलाह आपके सेंसर डेटा पर आधारित है। कीटनाशक या रोग के लिए नजदीकी कृषि विज्ञान केंद्र (KVK) से संपर्क करें।"
        : "Note: Grounded on your soil readings. For pests or diseases, consult your local Krishi Vigyan Kendra (KVK).";

    return NextResponse.json({
      ok: true,
      mode,
      answer: answerText,
      disclaimer,
      citedReading: {
        nitrogen: reading.nitrogen,
        phosphorus: reading.phosphorus,
        potassium: reading.potassium,
        moisture: reading.moisture,
      },
    });
  } catch (err) {
    console.error("AI chat error:", err);
    return NextResponse.json(
      { error: "Kisan Sahayak is busy. Please check the 'What to Apply' screen." },
      { status: 500 }
    );
  }
}

function buildDeterministicChatReply(
  question: string,
  lang: string,
  reading: { nitrogen: number; phosphorus: number; potassium: number; moisture: number; ph: number },
  rec: ReturnType<typeof generateRecommendation>,
  weather: Awaited<ReturnType<typeof getWeatherAdvisory>>,
  crop: { nameEn: string; nameHi: string }
): string {
  const q = question.toLowerCase();
  const isPestOrDisease =
    /pest|disease|insect|keeda|rog|bimari|fungus|spray|pesticide|कीड़ा|रोग|बीमारी|दवाई|स्प्रे/.test(q);

  if (isPestOrDisease) {
    return lang === "hi"
      ? `आपके खेत में नाइट्रोजन ${reading.nitrogen} kg/ha (${rec.statuses.N === "low" ? "कम" : "ठीक"}) और नमी ${reading.moisture}% है। कीट या बीमारी की दवाई के लिए कृपया बिना जांच के कोई रसायन न मिलाएं — अपने नजदीकी कृषि विज्ञान केंद्र (KVK) या कृषि अधिकारी को पत्ती दिखाकर सही सलाह लें।`
      : `Your soil has Nitrogen ${reading.nitrogen} kg/ha and moisture ${reading.moisture}%. For pests or disease sprays, please do not mix chemicals blindly — show an affected leaf to your nearest Krishi Vigyan Kendra (KVK) or agriculture officer for safe guidance.`;
  }

  const isWeather = /rain|weather|barish|mausam|बारिश|मौसम|पानी/.test(q);
  if (isWeather) {
    return lang === "hi"
      ? `क्योंकि आपकी मिट्टी में नमी ${reading.moisture}% है और नाइट्रोजन ${reading.nitrogen} kg/ha है: ${weather.advisoryHi}`
      : `Because your soil moisture is ${reading.moisture}% and Nitrogen is ${reading.nitrogen} kg/ha: ${weather.advisoryEn}`;
  }

  if (lang === "hi") {
    return `क्योंकि आपके ${crop.nameHi} के खेत में नाइट्रोजन ${reading.nitrogen} kg/ha, फॉस्फोरस ${reading.phosphorus} kg/ha और पोटाश ${reading.potassium} kg/ha है: ${rec.summaryHi} ${weather.shouldDelayFertilizer ? weather.advisoryHi : `इससे आपकी लगभग ₹${rec.economics.moneySavedInr} की बचत होगी।`}`;
  }

  return `Because your ${crop.nameEn} field currently reads Nitrogen ${reading.nitrogen} kg/ha (${rec.statuses.N}), Phosphorus ${reading.phosphorus} kg/ha (${rec.statuses.P}), and Potassium ${reading.potassium} kg/ha (${rec.statuses.K}): ${rec.summaryEn} ${weather.shouldDelayFertilizer ? weather.advisoryEn : `You save about ₹${rec.economics.moneySavedInr} compared to usual application.`}`;
}
