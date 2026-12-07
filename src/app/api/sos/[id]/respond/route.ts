import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { sosRespondSchema } from "@/lib/validation";
import {
  responderRespondToSos,
  serializeSosForViewer,
  SosError,
} from "@/lib/sos-service";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = await req.json();
    const parsed = sosRespondSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid response decision" },
        { status: 400 }
      );
    }

    const updated = await responderRespondToSos({
      sosId: id,
      responder: user,
      decision: parsed.data.decision,
    });

    return NextResponse.json({
      session: serializeSosForViewer(updated, user),
    });
  } catch (err) {
    if (err instanceof SosError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    console.error("[SOS_RESPOND_ERROR]", err);
    return NextResponse.json(
      { error: "Failed to respond to SOS alert." },
      { status: 500 }
    );
  }
}
