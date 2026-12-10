import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      institutionScope: user.institutionScope,
      responderVerificationStatus: user.responderVerificationStatus,
      responderIsAvailable: user.responderIsAvailable,
      capabilities: user.capabilities,
      preferredLanguage: user.preferredLanguage,
      reducedMotion: user.reducedMotion,
      soundAlertsEnabled: user.soundAlertsEnabled,
      browserNotificationsEnabled: user.browserNotificationsEnabled,
      hasSafePin: user.hasSafePin,
      nearbyAlertsEnabled: user.nearbyAlertsEnabled,
    },
  });
}
