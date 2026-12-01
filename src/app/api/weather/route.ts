import { NextRequest, NextResponse } from "next/server";
import { DISTRICT_COORDS, getWeatherAdvisory } from "@/lib/weather";

export async function GET(req: NextRequest) {
  const district = req.nextUrl.searchParams.get("district") || "Jaipur";
  const latParam = req.nextUrl.searchParams.get("lat");
  const lonParam = req.nextUrl.searchParams.get("lon");

  const preset = DISTRICT_COORDS[district] ?? DISTRICT_COORDS.Jaipur;
  const lat = latParam ? Number(latParam) : preset.lat;
  const lon = lonParam ? Number(lonParam) : preset.lon;

  const advisory = await getWeatherAdvisory(
    Number.isFinite(lat) ? lat : preset.lat,
    Number.isFinite(lon) ? lon : preset.lon,
    `${district}, ${preset.state}`
  );

  return NextResponse.json(advisory);
}
