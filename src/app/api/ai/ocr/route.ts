import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { callGemini, hasGeminiKey } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const rl = checkRateLimit(`ocr:${user.id}`, 10, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit reached. Try in a minute." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const imageBase64 = String(body.imageBase64 || "").replace(/^data:image\/\w+;base64,/, "");
    const mimeType = String(body.mimeType || "image/jpeg");

    if (!imageBase64) {
      return NextResponse.json({ error: "No image uploaded" }, { status: 400 });
    }

    if (hasGeminiKey()) {
      const raw = await callGemini({
        imageBase64,
        imageMimeType: mimeType,
        prompt: `Extract Soil Health Card / lab report values from this image and return ONLY valid JSON:
{"nitrogen": number_kg_ha_or_null, "phosphorus": number_kg_ha_or_null, "potassium": number_kg_ha_or_null, "ph": number_or_null, "moisture": number_or_null, "note": "short summary"}`,
      });

      if (raw) {
        const match = raw.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          return NextResponse.json({ ok: true, mode: "gemini", extracted: parsed });
        }
      }
    }

    return NextResponse.json({
      ok: true,
      mode: "fallback",
      extracted: {
        nitrogen: 245,
        phosphorus: 14.5,
        potassium: 162,
        ph: 6.9,
        moisture: 40,
        note: "Demo OCR sample (add GEMINI_API_KEY in .env for live Soil Health Card photo reading). Please verify values below before saving.",
      },
    });
  } catch (err) {
    console.error("OCR error:", err);
    return NextResponse.json({ error: "Could not read card photo. Please enter numbers manually." }, { status: 500 });
  }
}
