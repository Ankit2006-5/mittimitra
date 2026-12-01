import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCropsConfig } from "@/lib/config";
import { DISTRICT_COORDS } from "@/lib/weather";
import { generateSimulatedReadings } from "@/lib/simulator";
import { ensureSeeded } from "@/lib/ensureSeeded";

export async function GET() {
  const user = await getSessionUser();
  const crops = getCropsConfig();

  if (!user) {
    return NextResponse.json({ user: null, crops, districts: Object.keys(DISTRICT_COORDS) });
  }

  return NextResponse.json({
    user,
    crops,
    districts: Object.keys(DISTRICT_COORDS),
  });
}

export async function PATCH(req: NextRequest) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const language = typeof body.language === "string" ? body.language : user.language;
    const district = typeof body.district === "string" ? body.district : user.district;
    const state =
      typeof body.state === "string"
        ? body.state
        : DISTRICT_COORDS[district]?.state ?? user.state;
    const name = typeof body.name === "string" && body.name.trim() ? body.name.trim() : user.name;
    const onboarded = typeof body.onboarded === "boolean" ? body.onboarded : user.onboarded;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { language, state, district, name, onboarded },
    });

    // If onboarding provides initial cropId and areaAcres and user has no fields yet, create first field
    if (body.cropId && user.fields.length === 0) {
      const coords = DISTRICT_COORDS[district] ?? DISTRICT_COORDS.Jaipur;
      const areaAcres = Math.max(0.25, Math.min(200, Number(body.areaAcres) || 2.0));
      const field = await prisma.field.create({
        data: {
          userId: user.id,
          name: body.fieldName || (language === "hi" ? "मेरा मुख्य खेत" : "My Main Field"),
          cropId: String(body.cropId),
          cropStage: String(body.cropStage || "vegetative"),
          areaAcres,
          latitude: coords.lat,
          longitude: coords.lon,
        },
      });

      const series = generateSimulatedReadings({ days: 90, seed: 20269 });
      await prisma.reading.createMany({
        data: series.map((r) => ({
          fieldId: field.id,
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
    }

    const refreshed = await prisma.user.findUnique({
      where: { id: updated.id },
      include: { fields: { include: { crop: true, devices: true }, orderBy: { createdAt: "asc" } } },
    });

    return NextResponse.json({ ok: true, user: refreshed });
  } catch (err) {
    console.error("User PATCH error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const coords = DISTRICT_COORDS[user.district] ?? DISTRICT_COORDS.Jaipur;
    const areaAcres = Math.max(0.25, Math.min(200, Number(body.areaAcres) || 1.5));

    const field = await prisma.field.create({
      data: {
        userId: user.id,
        name: String(body.name || "नया खेत (New Field)").slice(0, 60),
        cropId: String(body.cropId || "wheat"),
        cropStage: String(body.cropStage || "sowing"),
        areaAcres,
        latitude: coords.lat,
        longitude: coords.lon,
      },
      include: { crop: true },
    });

    const series = generateSimulatedReadings({
      days: 90,
      seed: Math.floor(Math.random() * 100000),
    });
    await prisma.reading.createMany({
      data: series.map((r) => ({
        fieldId: field.id,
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

    return NextResponse.json({ ok: true, field });
  } catch (err) {
    console.error("Create field error:", err);
    return NextResponse.json({ error: "Could not create field." }, { status: 500 });
  }
}
