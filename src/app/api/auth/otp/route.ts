import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rateLimit";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth";
import { generateSimulatedReadings } from "@/lib/simulator";
import { DISTRICT_COORDS } from "@/lib/weather";
import { ensureSeeded } from "@/lib/ensureSeeded";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`otp:${ip}`, 15, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    await ensureSeeded();
    const body = await req.json();
    const action = body.action as string;

    if (action === "send_otp") {
      const phone = String(body.phone || "").replace(/\D/g, "");
      if (phone.length < 10) {
        return NextResponse.json(
          { error: "Please enter a valid 10-digit mobile number." },
          { status: 400 }
        );
      }
      // In dev mode, mock OTP is 1234 (never exposed as real SMS secret; shown as dev hint)
      return NextResponse.json({
        ok: true,
        message: "OTP sent (dev mock mode: use 1234)",
      });
    }

    if (action === "verify_otp") {
      const phone = String(body.phone || "").replace(/\D/g, "");
      const otp = String(body.otp || "").trim();
      const expectedOtp = process.env.DEV_MOCK_OTP || "1234";

      if (phone.length < 10) {
        return NextResponse.json({ error: "Invalid mobile number." }, { status: 400 });
      }
      if (otp !== expectedOtp) {
        return NextResponse.json({ error: "Wrong OTP. Use 1234 in demo mode." }, { status: 401 });
      }

      let user = await prisma.user.findUnique({ where: { phone } });
      if (!user) {
        user = await prisma.user.create({
          data: {
            phone,
            name: `Kisan ${phone.slice(-4)}`,
            language: "hi",
            onboarded: false,
            isGuest: false,
          },
        });
      }
      await setSessionCookie(user.id);
      return NextResponse.json({ ok: true, user });
    }

    if (action === "demo_farmer") {
      const demo = await prisma.user.findUnique({ where: { phone: "9876543210" } });
      if (!demo) {
        return NextResponse.json({ error: "Demo account not seeded yet." }, { status: 404 });
      }
      await setSessionCookie(demo.id);
      return NextResponse.json({ ok: true, user: demo });
    }

    if (action === "guest") {
      const guest = await prisma.user.create({
        data: {
          name: "मेहमान किसान (Guest)",
          language: body.language === "en" ? "en" : "hi",
          state: "Rajasthan",
          district: "Jaipur",
          isGuest: true,
          onboarded: false,
        },
      });
      await setSessionCookie(guest.id);
      return NextResponse.json({ ok: true, user: guest });
    }

    if (action === "quick_guest_with_demo_field") {
      const coords = DISTRICT_COORDS.Jaipur;
      const guest = await prisma.user.create({
        data: {
          name: "मेहमान किसान (Guest)",
          language: body.language === "en" ? "en" : "hi",
          state: "Rajasthan",
          district: "Jaipur",
          isGuest: true,
          onboarded: true,
        },
      });
      const field = await prisma.field.create({
        data: {
          userId: guest.id,
          name: "मेरा खेत (My Field)",
          cropId: "wheat",
          cropStage: "vegetative",
          areaAcres: 2.0,
          latitude: coords.lat,
          longitude: coords.lon,
        },
      });
      const series = generateSimulatedReadings({ days: 90, seed: Date.now() % 90000 });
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
      await setSessionCookie(guest.id);
      return NextResponse.json({ ok: true, user: guest });
    }

    return NextResponse.json({ error: "Invalid auth action." }, { status: 400 });
  } catch (err) {
    console.error("Auth OTP error:", err);
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
