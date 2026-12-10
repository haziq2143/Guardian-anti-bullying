import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { updateSosLocationSchema } from "@/lib/validation";
import {
  serializeSosForViewer,
  SosError,
  updateSosLiveLocation,
} from "@/lib/sos-service";
import { isSameOriginMutation } from "@/lib/security";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin location updates are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateSosLocationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid coordinates." },
        { status: 400 }
      );
    }

    const updated = await updateSosLiveLocation({
      sosId: id,
      actor: user,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      locationAccuracy: parsed.data.locationAccuracy,
      locationLabel: parsed.data.locationLabel,
    });

    return NextResponse.json({
      session: serializeSosForViewer(updated, user),
    });
  } catch (err) {
    if (err instanceof SosError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Unable to update live location." },
      { status: 400 }
    );
  }
}
