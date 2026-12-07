import { NextResponse } from "next/server";
import { getSessionUserFromRequest, SESSION_COOKIE_NAME } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (user) {
    await prisma.session.delete({ where: { id: user.sessionId } }).catch(() => {});
    await logAudit({
      actorId: user.id,
      action: "AUTH_LOGOUT",
      resourceType: "User",
      resourceId: user.id,
      outcome: "SUCCESS",
    });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
