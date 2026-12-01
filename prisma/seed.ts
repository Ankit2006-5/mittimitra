import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";
import { generateSimulatedReadings } from "../src/lib/simulator.ts";
import { generateRecommendation } from "../src/lib/recommender.ts";
import type { CropConfig, ThresholdsConfig } from "../src/lib/types.ts";

const prisma = new PrismaClient();

export async function seedDatabase() {
  const cropsPath = path.join(process.cwd(), "config", "crops.json");
  const thresholdsPath = path.join(process.cwd(), "config", "thresholds.json");
  const crops = JSON.parse(fs.readFileSync(cropsPath, "utf-8")) as CropConfig[];
  const thresholds = JSON.parse(fs.readFileSync(thresholdsPath, "utf-8")) as ThresholdsConfig;

  for (const crop of crops) {
    await prisma.crop.upsert({
      where: { id: crop.id },
      update: {
        nameEn: crop.nameEn,
        nameHi: crop.nameHi,
        icon: crop.icon,
        season: crop.season,
        targetN: crop.targetN,
        targetP: crop.targetP,
        targetK: crop.targetK,
        optimalPhMin: crop.optimalPhMin,
        optimalPhMax: crop.optimalPhMax,
        optimalMoistureMin: crop.optimalMoistureMin,
        optimalMoistureMax: crop.optimalMoistureMax,
        optimalTempMin: crop.optimalTempMin,
        optimalTempMax: crop.optimalTempMax,
        doseNPerAcre: crop.recommendedDoseKgPerAcre.N,
        dosePPerAcre: crop.recommendedDoseKgPerAcre.P2O5,
        doseKPerAcre: crop.recommendedDoseKgPerAcre.K2O,
        baselineYieldKgAcre: crop.baselineYieldKgPerAcre,
        cropPricePerKgInr: crop.cropPricePerKgInr,
      },
      create: {
        id: crop.id,
        nameEn: crop.nameEn,
        nameHi: crop.nameHi,
        icon: crop.icon,
        season: crop.season,
        targetN: crop.targetN,
        targetP: crop.targetP,
        targetK: crop.targetK,
        optimalPhMin: crop.optimalPhMin,
        optimalPhMax: crop.optimalPhMax,
        optimalMoistureMin: crop.optimalMoistureMin,
        optimalMoistureMax: crop.optimalMoistureMax,
        optimalTempMin: crop.optimalTempMin,
        optimalTempMax: crop.optimalTempMax,
        doseNPerAcre: crop.recommendedDoseKgPerAcre.N,
        dosePPerAcre: crop.recommendedDoseKgPerAcre.P2O5,
        doseKPerAcre: crop.recommendedDoseKgPerAcre.K2O,
        baselineYieldKgAcre: crop.baselineYieldKgPerAcre,
        cropPricePerKgInr: crop.cropPricePerKgInr,
      },
    });
  }

  // Upsert demo farmer
  let demoUser = await prisma.user.findUnique({
    where: { phone: "9876543210" },
    include: { fields: true },
  });

  if (!demoUser) {
    demoUser = await prisma.user.create({
      data: {
        phone: "9876543210",
        name: "रमेश पटेल (Ramesh Patel)",
        language: "hi",
        state: "Rajasthan",
        district: "Jaipur",
        isGuest: false,
        onboarded: true,
      },
      include: { fields: true },
    });
  }

  if (demoUser.fields.length === 0) {
    const wheat = crops.find((c) => c.id === "wheat")!;
    const mustard = crops.find((c) => c.id === "mustard")!;

    const field1 = await prisma.field.create({
      data: {
        userId: demoUser.id,
        name: "उत्तरी खेत (North Plot)",
        cropId: wheat.id,
        cropStage: "vegetative",
        areaAcres: 2.5,
        latitude: 26.9124,
        longitude: 75.7873,
        usualUreaKgAcre: 65,
        usualDapKgAcre: 35,
        usualMopKgAcre: 20,
      },
    });

    const field2 = await prisma.field.create({
      data: {
        userId: demoUser.id,
        name: "दक्षिणी खेत (South Plot)",
        cropId: mustard.id,
        cropStage: "flowering",
        areaAcres: 1.5,
        latitude: 26.9124,
        longitude: 75.7873,
        usualUreaKgAcre: 45,
        usualDapKgAcre: 25,
        usualMopKgAcre: 15,
      },
    });

    // Seed 90 days of simulated readings for field 1 (ending with low N)
    const series1 = generateSimulatedReadings({
      days: 90,
      seed: 20261,
      initial: { nitrogen: 340, phosphorus: 16.8, potassium: 185, ph: 6.9, moisture: 42, temperature: 22 },
    });
    // Ensure final day clearly shows low N for immediate impactful demo
    const last1 = series1[series1.length - 1];
    last1.nitrogen = 192.4;
    last1.phosphorus = 15.2;
    last1.potassium = 168.5;
    last1.moisture = 38.0;
    last1.temperature = 21.5;

    await prisma.reading.createMany({
      data: series1.map((r) => ({
        fieldId: field1.id,
        nitrogen: r.nitrogen,
        phosphorus: r.phosphorus,
        potassium: r.potassium,
        ph: r.ph,
        moisture: r.moisture,
        temperature: r.temperature,
        source: "simulated",
        recordedAt: r.recordedAt ? new Date(r.recordedAt) : new Date(),
      })),
    });

    // Seed 90 days for field 2
    const series2 = generateSimulatedReadings({
      days: 90,
      seed: 20262,
      initial: { nitrogen: 360, phosphorus: 18.0, potassium: 125, ph: 7.2, moisture: 36, temperature: 21 },
    });
    const last2 = series2[series2.length - 1];
    last2.nitrogen = 305.0;
    last2.phosphorus = 16.4;
    last2.potassium = 96.0;

    await prisma.reading.createMany({
      data: series2.map((r) => ({
        fieldId: field2.id,
        nitrogen: r.nitrogen,
        phosphorus: r.phosphorus,
        potassium: r.potassium,
        ph: r.ph,
        moisture: r.moisture,
        temperature: r.temperature,
        source: "simulated",
        recordedAt: r.recordedAt ? new Date(r.recordedAt) : new Date(),
      })),
    });

    // Register demo ESP32 device
    await prisma.device.upsert({
      where: { apiKey: "mm_demo_esp32_key_2026" },
      update: {},
      create: {
        fieldId: field1.id,
        name: "ESP32-RS485-NPK-01",
        apiKey: "mm_demo_esp32_key_2026",
        isActive: true,
        lastSeenAt: new Date(),
      },
    });

    // Initial recommendation for field 1
    const rec1 = generateRecommendation({
      reading: last1,
      crop: wheat,
      thresholds,
      stage: "vegetative",
      areaAcres: field1.areaAcres,
      usualPractice: {
        ureaKgPerAcre: field1.usualUreaKgAcre,
        dapKgPerAcre: field1.usualDapKgAcre,
        mopKgPerAcre: field1.usualMopKgAcre,
      },
    });

    await prisma.recommendation.create({
      data: {
        fieldId: field1.id,
        cropId: wheat.id,
        cropStage: "vegetative",
        ureaKgPerAcre: rec1.perAcre.ureaKg,
        dapKgPerAcre: rec1.perAcre.dapKg,
        mopKgPerAcre: rec1.perAcre.mopKg,
        sspKgPerAcre: rec1.perAcre.sspKg,
        moneySavedInr: rec1.economics.moneySavedInr,
        yieldGainPct: rec1.economics.estimatedYieldGainPct,
        summaryEn: rec1.summaryEn,
        summaryHi: rec1.summaryHi,
        detailsJson: JSON.stringify(rec1),
      },
    });

    // Initial actionable alerts
    await prisma.alert.createMany({
      data: [
        {
          userId: demoUser.id,
          fieldId: field1.id,
          type: "nutrient_low",
          severity: "critical",
          titleEn: "Nitrogen is LOW in North Plot",
          titleHi: "उत्तरी खेत में नाइट्रोजन कम है",
          messageEn: `Nitrogen dropped to ${last1.nitrogen} kg/ha. Check daily and apply split Urea dose after checking weather.`,
          messageHi: `नाइट्रोजन घटकर ${last1.nitrogen} kg/ha हो गया है। मौसम देखकर यूरिया की किस्त डालें और रोज़ जांचें।`,
        },
        {
          userId: demoUser.id,
          fieldId: field1.id,
          type: "check_reminder",
          severity: "info",
          titleEn: "Daily Nitrogen check due",
          titleHi: "नाइट्रोजन की दैनिक जांच का समय",
          messageEn: "Nitrogen changes fast with water and plant uptake. Check N daily; P only weekly.",
          messageHi: "नाइट्रोजन रोज़ बदलता है — इसे रोज़ जांचें। फॉस्फोरस हफ्ते में 1 बार जांचना काफी है।",
        },
      ],
    });
  }

  return demoUser;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("seed.ts")) {
  seedDatabase()
    .then(() => {
      console.log("MittiMitra database seeded successfully.");
    })
    .catch((err) => {
      console.error("Seed error:", err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
