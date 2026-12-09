import { NextResponse } from "next/server";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!canVerifyResponders(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "SAFE_ZONE_REVIEW_ACCESS_DENIED",
      resourceType: "SafeZoneLocation",
      resourceId: "queue",
      outcome: "DENIED",
    });
    return NextResponse.json({ error: "Administrator role required." }, { status: 403 });
  }

  const locations = await prisma.safeZoneLocation.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      submittedBy: { select: { id: true, name: true, email: true } },
      verifiedBy: { select: { id: true, name: true } },
    },
  });
  return NextResponse.json({ locations });
}
