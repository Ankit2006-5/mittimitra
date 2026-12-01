import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCropsConfig, getThresholds, saveCropsConfig, saveThresholds } from "@/lib/config";

function checkAdminPin(req: NextRequest): boolean {
  const expected = process.env.ADMIN_PIN || "2026";
  const provided =
    req.headers.get("x-admin-pin") || req.nextUrl.searchParams.get("pin") || "";
  return provided === expected;
}

export async function GET(req: NextRequest) {
  if (!checkAdminPin(req)) {
    return NextResponse.json({ error: "Invalid Admin PIN (hint: 2026 in dev)" }, { status: 401 });
  }

  const format = req.nextUrl.searchParams.get("format");

  const users = await prisma.user.findMany({
    include: {
      fields: {
        include: {
          crop: true,
          readings: { orderBy: { recordedAt: "desc" }, take: 1 },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  if (format === "csv") {
    const rows = [
      "Farmer,Phone,District,Field,Crop,AreaAcres,Stage,N_kg_ha,P_kg_ha,K_kg_ha,pH,MoisturePct",
    ];
    for (const u of users) {
      for (const f of u.fields) {
        const r = f.readings[0];
        rows.push(
          [
            `"${u.name}"`,
            u.phone || "guest",
            u.district,
            `"${f.name}"`,
            f.crop.nameEn,
            f.areaAcres,
            f.cropStage,
            r?.nitrogen ?? "",
            r?.phosphorus ?? "",
            r?.potassium ?? "",
            r?.ph ?? "",
            r?.moisture ?? "",
          ].join(",")
        );
      }
    }
    return new NextResponse(rows.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="mittimitra-farmers-export.csv"',
      },
    });
  }

  const feedbacks = await prisma.feedback.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({
    thresholds: getThresholds(),
    crops: getCropsConfig(),
    users,
    feedbacks,
  });
}

export async function PUT(req: NextRequest) {
  if (!checkAdminPin(req)) {
    return NextResponse.json({ error: "Invalid Admin PIN" }, { status: 401 });
  }

  try {
    const body = await req.json();
    if (body.thresholds) {
      saveThresholds(body.thresholds);
    }
    if (body.crops) {
      saveCropsConfig(body.crops);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Admin PUT error:", err);
    return NextResponse.json({ error: "Failed to save configuration" }, { status: 500 });
  }
}
