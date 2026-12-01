import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rateLimit";
import { callGemini, hasGeminiKey } from "@/lib/gemini";
import { getThresholds } from "@/lib/config";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const rl = checkRateLimit(`leaf:${user.id}`, 10, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many photo checks. Please wait a minute." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const imageBase64 = String(body.imageBase64 || "").replace(/^data:image\/\w+;base64,/, "");
    const mimeType = String(body.mimeType || "image/jpeg");
    const symptomHint = String(body.symptomHint || "");
    const fieldId = String(body.fieldId || user.fields[0]?.id || "");
    const lang = body.language === "en" ? "en" : "hi";

    const latest = fieldId
      ? await prisma.reading.findFirst({
          where: { fieldId },
          orderBy: { recordedAt: "desc" },
        })
      : null;

    const thresholds = getThresholds();
    const reading = latest ?? { nitrogen: 195, phosphorus: 15, potassium: 168 };

    if (hasGeminiKey() && imageBase64) {
      const prompt = `Look at this crop leaf photo. Cross-check with the field's soil NPK data: N=${reading.nitrogen} kg/ha (low <${thresholds.nutrients.N.lowMax}), P=${reading.phosphorus} kg/ha (low <${thresholds.nutrients.P.lowMax}), K=${reading.potassium} kg/ha (low <${thresholds.nutrients.K.lowMax}).
Reply in ${lang === "hi" ? "simple Hindi" : "simple English"} in 3 short bullet points:
1. Likely deficiency or issue (yellow older leaves=N, purplish=P, brown edges=K, or possible disease).
2. Whether it matches the soil NPK sensor data.
3. Safe next step (mention consulting KVK if it looks like pest/fungus). Never prescribe pesticide mixes.`;

      const text = await callGemini({ imageBase64, imageMimeType: mimeType, prompt });
      if (text) {
        return NextResponse.json({ ok: true, mode: "gemini", diagnosis: text, soilContext: reading });
      }
    }

    // Rule + symptom + soil NPK cross-check fallback
    const likelyIssuesHi: string[] = [];
    const likelyIssuesEn: string[] = [];

    if (reading.nitrogen < thresholds.nutrients.N.lowMax || symptomHint === "yellow") {
      likelyIssuesHi.push(
        `• पीली निचली पत्तियां + मिट्टी में कम नाइट्रोजन (${reading.nitrogen} kg/ha): यह नाइट्रोजन की कमी हो सकती है। 'क्या डालें' में बताई यूरिया की किस्त डालें।`
      );
      likelyIssuesEn.push(
        `• Yellow lower leaves + low soil Nitrogen (${reading.nitrogen} kg/ha): Likely Nitrogen deficiency. Follow the split Urea dose in 'What to Apply'.`
      );
    }
    if (reading.phosphorus < thresholds.nutrients.P.lowMax || symptomHint === "purple") {
      likelyIssuesHi.push(
        `• बैंगनी रंगत + कम फॉस्फोरस (${reading.phosphorus} kg/ha): फॉस्फोरस की कमी का संकेत है।`
      );
      likelyIssuesEn.push(
        `• Purplish leaf tint + low Phosphorus (${reading.phosphorus} kg/ha): Matches Phosphorus deficiency.`
      );
    }
    if (reading.potassium < thresholds.nutrients.K.lowMax || symptomHint === "brown") {
      likelyIssuesHi.push(
        `• पत्ती के सूखे/भूरे किनारे + कम पोटाश (${reading.potassium} kg/ha): पोटाश की कमी का संकेत है।`
      );
      likelyIssuesEn.push(
        `• Brown/burnt leaf edges + low Potassium (${reading.potassium} kg/ha): Matches Potassium deficiency.`
      );
    }

    if (likelyIssuesHi.length === 0) {
      likelyIssuesHi.push(
        `• आपकी मिट्टी में NPK (N:${reading.nitrogen}, P:${reading.phosphorus}, K:${reading.potassium}) ठीक दिख रहा है। यदि पत्ती पर धब्बे या कीड़े दिखें, तो कृपया नजदीकी कृषि विज्ञान केंद्र (KVK) में जांच कराएं।`
      );
      likelyIssuesEn.push(
        `• Soil NPK (N:${reading.nitrogen}, P:${reading.phosphorus}, K:${reading.potassium}) looks normal. If you see spots or insects on leaves, please consult your nearest Krishi Vigyan Kendra (KVK).`
      );
    }

    return NextResponse.json({
      ok: true,
      mode: "fallback",
      diagnosis: (lang === "hi" ? likelyIssuesHi : likelyIssuesEn).join("\n"),
      soilContext: reading,
    });
  } catch (err) {
    console.error("Leaf diagnosis error:", err);
    return NextResponse.json({ error: "Could not analyze leaf photo" }, { status: 500 });
  }
}
