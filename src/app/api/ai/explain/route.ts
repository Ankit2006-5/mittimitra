import { NextRequest, NextResponse } from "next/server";
import { callGemini, hasGeminiKey } from "@/lib/gemini";
import { getLanguageInfo } from "@/i18n";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const topic = String(body.topic || "N");
    const value = Number(body.value ?? 0);
    const status = String(body.status || "medium");
    const langCode = typeof body.language === "string" ? body.language : "hi";
    const langInfo = getLanguageInfo(langCode);
    const lang = langCode === "en" ? "en" : "hi";

    if (hasGeminiKey()) {
      const prompt = `Explain in 2 very simple sentences in ${langInfo.englishName} (${langInfo.label}) for a farmer why soil ${topic} = ${value} (status: ${status}) matters and how often to check it.`;
      const text = await callGemini({ prompt, cacheTtlMs: 30 * 60 * 1000 });
      if (text) {
        return NextResponse.json({ explanation: text, mode: "gemini" });
      }
    }

    const fallbackHi: Record<string, string> = {
      N: `नाइट्रोजन (${value} kg/ha) फसल को हरा और तेज़ बढ़ाता है। यह पानी के साथ जल्दी बहता है, इसलिए इसे रोज़ जांचना और किस्तों में डालना जरूरी है।`,
      P: `फॉस्फोरस (${value} kg/ha) जड़ों को मजबूत बनाता है। यह मिट्टी में बहुत स्थिर रहता है, इसलिए हफ्ते में एक बार जांच काफी है।`,
      K: `पोटाश (${value} kg/ha) फसल को बीमारी और सूखे से बचाता है। हर 3-4 दिन में इसकी जांच करें।`,
      moisture: `मिट्टी की नमी (${value}%) सही होने पर ही जड़ें खाद सोख पाती हैं। बहुत सूखी मिट्टी में यूरिया न डालें।`,
      temperature: `मिट्टी का तापमान (${value}°C) जड़ों की ताकत और खाद घुलने की रफ्तार तय करता है।`,
      ph: `मिट्टी का pH (${value}) बताता है कि मिट्टी खट्टी या क्षारीय तो नहीं है। 6.0 से 7.5 के बीच pH सबसे अच्छा होता है।`,
    };

    const fallbackEn: Record<string, string> = {
      N: `Nitrogen (${value} kg/ha) drives green leaf growth. It washes away and gets used fast, so check it daily and apply Urea in split doses.`,
      P: `Phosphorus (${value} kg/ha) builds strong roots. It stays stable in soil for weeks, so checking weekly is enough.`,
      K: `Potassium (${value} kg/ha) improves grain quality and drought resistance. Check every 3-4 days.`,
      moisture: `Soil moisture (${value}%) helps roots absorb nutrients. Always avoid spreading Urea on bone-dry or flooded soil.`,
      temperature: `Soil temperature (${value}°C) controls root activity and how fast nutrients become available.`,
      ph: `Soil pH (${value}) shows acidity or alkalinity. Between 6.0 and 7.5 lets crops absorb fertilizer best.`,
    };

    const map = lang === "hi" ? fallbackHi : fallbackEn;
    return NextResponse.json({
      explanation: map[topic] || map.N,
      mode: "fallback",
    });
  } catch {
    return NextResponse.json({ error: "Unable to generate explanation" }, { status: 500 });
  }
}
