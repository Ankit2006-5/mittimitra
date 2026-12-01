import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rating = Number(body.rating);
    if (![1, -1].includes(rating)) {
      return NextResponse.json({ error: "Rating must be 1 or -1" }, { status: 400 });
    }

    const fb = await prisma.feedback.create({
      data: {
        userId: user.id,
        recommendationId: body.recommendationId ? String(body.recommendationId) : null,
        rating,
        workedLater: typeof body.workedLater === "boolean" ? body.workedLater : null,
        comment: typeof body.comment === "string" ? body.comment.slice(0, 300) : null,
      },
    });

    return NextResponse.json({ ok: true, feedback: fb });
  } catch (err) {
    console.error("Feedback error:", err);
    return NextResponse.json({ error: "Failed to save feedback" }, { status: 500 });
  }
}
