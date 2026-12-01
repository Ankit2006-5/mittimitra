import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const alerts = await prisma.alert.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ alerts });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const body = await req.json();
  if (body.markAllRead) {
    await prisma.alert.updateMany({
      where: { userId: user.id },
      data: { isRead: true },
    });
  } else if (body.alertId) {
    await prisma.alert.updateMany({
      where: { id: String(body.alertId), userId: user.id },
      data: { isRead: true },
    });
  }
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = await req.json();
  const alert = await prisma.alert.create({
    data: {
      userId: user.id,
      fieldId: body.fieldId ? String(body.fieldId) : null,
      type: String(body.type || "reminder"),
      severity: String(body.severity || "info"),
      titleEn: String(body.titleEn || "Soil check reminder"),
      titleHi: String(body.titleHi || "मिट्टी जांच अनुस्मारक"),
      messageEn: String(body.messageEn || "Time to check Nitrogen levels today."),
      messageHi: String(body.messageHi || "आज नाइट्रोजन की जांच करने का समय है।"),
    },
  });

  // Optional Twilio WhatsApp / SMS dispatch if configured in env
  let whatsappSent = false;
  if (
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_WHATSAPP_FROM &&
    user.phone
  ) {
    try {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const token = process.env.TWILIO_AUTH_TOKEN;
      const authHeader = Buffer.from(`${sid}:${token}`).toString("base64");
      const form = new URLSearchParams({
        From: process.env.TWILIO_WHATSAPP_FROM,
        To: `whatsapp:+91${user.phone}`,
        Body: `${alert.titleHi}\n${alert.messageHi}`,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${authHeader}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        }
      );
      whatsappSent = res.ok;
    } catch {
      whatsappSent = false;
    }
  }

  return NextResponse.json({ ok: true, alert, whatsappSent });
}
