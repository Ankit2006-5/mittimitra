import { NextRequest, NextResponse } from "next/server";
import { getCropsConfig } from "@/lib/config";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const n = Number(body.nitrogen ?? 240);
    const p = Number(body.phosphorus ?? 15);
    const k = Number(body.potassium ?? 165);
    const ph = Number(body.ph ?? 6.8);
    const moisture = Number(body.moisture ?? 40);
    const temperature = Number(body.temperature ?? 24);
    const seasonFilter = body.season ? String(body.season).toLowerCase() : null;
    const lang = body.language === "en" ? "en" : "hi";

    const crops = getCropsConfig();
    const candidates = seasonFilter
      ? crops.filter((c) => c.season === seasonFilter || c.season === "annual")
      : crops;

    const scored = candidates.map((crop) => {
      const nDiff = Math.abs(n - crop.targetN) / Math.max(crop.targetN, 1);
      const pDiff = Math.abs(p - crop.targetP) / Math.max(crop.targetP, 1);
      const kDiff = Math.abs(k - crop.targetK) / Math.max(crop.targetK, 1);
      const phPenalty = ph >= crop.optimalPhMin && ph <= crop.optimalPhMax ? 0 : 0.45;
      const moistPenalty =
        moisture >= crop.optimalMoistureMin && moisture <= crop.optimalMoistureMax ? 0 : 0.35;
      const tempPenalty =
        temperature >= crop.optimalTempMin && temperature <= crop.optimalTempMax ? 0 : 0.35;

      const totalPenalty = nDiff * 0.3 + pDiff * 0.2 + kDiff * 0.2 + phPenalty + moistPenalty + tempPenalty;
      const matchPct = Math.max(40, Math.min(98, Math.round((1 - totalPenalty / 2.2) * 100)));

      const reasonEn =
        phPenalty === 0 && moistPenalty === 0
          ? `Matches your soil pH (${ph}) and moisture (${moisture}%) with balanced NPK need.`
          : `Good yield potential for your NPK levels (${n}/${p}/${k}); adjust irrigation slightly.`;
      const reasonHi =
        phPenalty === 0 && moistPenalty === 0
          ? `आपकी मिट्टी के pH (${ph}) और नमी (${moisture}%) के बिल्कुल अनुकूल है।`
          : `आपके NPK स्तर (${n}/${p}/${k}) के लिए अच्छी फसल है; सिंचाई का ध्यान रखें।`;

      return {
        id: crop.id,
        name: lang === "hi" ? crop.nameHi : crop.nameEn,
        icon: crop.icon,
        season: crop.season,
        matchPct,
        reason: lang === "hi" ? reasonHi : reasonEn,
      };
    });

    scored.sort((a, b) => b.matchPct - a.matchPct);
    return NextResponse.json({ crops: scored.slice(0, 3) });
  } catch {
    return NextResponse.json({ error: "Could not recommend crops" }, { status: 500 });
  }
}
