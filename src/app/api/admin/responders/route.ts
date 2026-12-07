import { NextResponse } from "next/server";
import { canVerifyResponders, getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (!canVerifyResponders(user.role)) {
    await logAudit({
      actorId: user.id,
      action: "ADMIN_RESPONDER_LIST_DENIED",
      resourceType: "ResponderProfile",
      resourceId: "list",
      outcome: "DENIED",
    });
    return NextResponse.json(
      { error: "Administrator privileges required to review responders." },
      { status: 403 }
    );
  }

  // Responder capability is platform-wide and location-based.
  // Institution scope is not used to filter capability applications.
  const profiles = await prisma.responderProfile.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          institutionScope: true,
          createdAt: true,
        },
      },
      verifiedBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return NextResponse.json({ responders: profiles });
}
