import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { detectSensorAnomaly } from "@/lib/anomaly";
import { getThresholds } from "@/lib/config";

/**
 * Unified Reading Ingestion Endpoint:
 * 1) IoT Sensor Mode: POST /api/readings with header `x-api-key: <device_api_key>`
 * 2) Manual / OCR Mode: POST /api/readings with authenticated session cookie + `fieldId`
 */
export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get("x-api-key")?.trim();
    const body = await req.json();

    let targetFieldId: string | null = null;
    let source = "manual";
    let ownerUserId: string | null = null;

    if (apiKey || body.apiKey) {
      const keyToCheck = apiKey || String(body.apiKey);
      const device = await prisma.device.findUnique({
        where: { apiKey: keyToCheck },
        include: { field: true },
      });
      if (!device || !device.isActive) {
        return NextResponse.json(
          { error: "Invalid or inactive IoT device API key." },
          { status: 401 }
        );
      }
      targetFieldId = device.fieldId;
      ownerUserId = device.field.userId;
      source = "iot";
      await prisma.device.update({
        where: { id: device.id },
        data: { lastSeenAt: new Date() },
      });
    } else {
      const user = await getSessionUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const fieldId = String(body.fieldId || user.fields[0]?.id || "");
      const field = await prisma.field.findFirst({
        where: { id: fieldId, userId: user.id },
      });
      if (!field) {
        return NextResponse.json({ error: "Field not found" }, { status: 404 });
      }
      targetFieldId = field.id;
      ownerUserId = user.id;
      source = body.source === "ocr" ? "ocr" : "manual";
    }

    const nitrogen = Number(body.nitrogen ?? body.n);
    const phosphorus = Number(body.phosphorus ?? body.p);
    const potassium = Number(body.potassium ?? body.k);
    const ph = body.ph !== undefined ? Number(body.ph) : 6.8;
    const moisture = body.moisture !== undefined ? Number(body.moisture) : 45;
    const temperature = body.temperature !== undefined ? Number(body.temperature) : 25;

    if (
      [nitrogen, phosphorus, potassium, ph, moisture, temperature].some((v) =>
        Number.isNaN(v)
      )
    ) {
      return NextResponse.json(
        { error: "Numeric values required for nitrogen, phosphorus, potassium, ph, moisture, temperature." },
        { status: 400 }
      );
    }

    const historyDesc = await prisma.reading.findMany({
      where: { fieldId: targetFieldId },
      orderBy: { recordedAt: "desc" },
      take: 5,
    });

    const candidate = { nitrogen, phosphorus, potassium, ph, moisture, temperature };
    const anomaly = detectSensorAnomaly(candidate, historyDesc);

    const reading = await prisma.reading.create({
      data: {
        fieldId: targetFieldId,
        nitrogen,
        phosphorus,
        potassium,
        ph,
        moisture,
        temperature,
        source,
        anomalyFlag: anomaly.hasAnomaly,
        anomalyNote: anomaly.hasAnomaly ? anomaly.reasonsEn.join(" ") : null,
        recordedAt: new Date(),
      },
    });

    const thresholds = getThresholds();
    if (ownerUserId) {
      if (anomaly.hasAnomaly) {
        await prisma.alert.create({
          data: {
            userId: ownerUserId,
            fieldId: targetFieldId,
            type: "anomaly",
            severity: "warning",
            titleEn: "Sensor reading looks unusual — please re-check",
            titleHi: "सेंसर रीडिंग में गड़बड़ी लग रही है — दोबारा जांचें",
            messageEn: anomaly.reasonsEn.join(" "),
            messageHi: anomaly.reasonsHi.join(" "),
          },
        });
      } else if (nitrogen < thresholds.nutrients.N.lowMax) {
        await prisma.alert.create({
          data: {
            userId: ownerUserId,
            fieldId: targetFieldId,
            type: "nutrient_low",
            severity: "critical",
            titleEn: "Nitrogen dropped below safe threshold",
            titleHi: "नाइट्रोजन सुरक्षित स्तर से कम हो गया",
            messageEn: `Latest reading (${source}): N=${nitrogen} kg/ha. Check 'What to Apply'.`,
            messageHi: `नई रीडिंग: नाइट्रोजन ${nitrogen} kg/ha है। 'क्या डालें' देखें।`,
          },
        });
      }
    }

    return NextResponse.json({
      ok: true,
      reading,
      anomaly,
    });
  } catch (err) {
    console.error("POST /api/readings error:", err);
    return NextResponse.json({ error: "Failed to store reading" }, { status: 500 });
  }
}
