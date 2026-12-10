import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import {
  getNearbyCommunityAlertsForUser,
  getTrustedContactAlertsForUser,
} from "@/lib/sos-service";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const [nearbyAlerts, trustedAlerts] = await Promise.all([
    getNearbyCommunityAlertsForUser(user),
    getTrustedContactAlertsForUser(user),
  ]);

  return NextResponse.json(
    { nearbyAlerts, trustedAlerts },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
