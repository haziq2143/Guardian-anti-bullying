import { NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sosTransitionSchema } from "@/lib/validation";
import {
  serializeSosForViewer,
  SosError,
  transitionSosStatus,
} from "@/lib/sos-service";
import { SosStatus } from "@/lib/constants";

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
    const parsed = sosTransitionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status transition" },
        { status: 400 }
      );
    }

    const updated = await transitionSosStatus({
      sosId: id,
      actor: user,
      nextStatus: parsed.data.nextStatus as SosStatus,
      reason: parsed.data.reason,
      pin: parsed.data.pin,
    });

    const isTrustedContact =
      updated.userId !== user.id
        ? Boolean(
            await prisma.trustedContact.findUnique({
              where: {
                ownerId_contactUserId: {
                  ownerId: updated.userId,
                  contactUserId: user.id,
                },
              },
              select: { id: true },
            })
          )
        : false;

    return NextResponse.json({
      session: serializeSosForViewer(updated, user, { isTrustedContact }),
    });
  } catch (err) {
    if (err instanceof SosError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    console.error("[SOS_TRANSITION_ERROR]", err);
    return NextResponse.json(
      { error: "Failed to update SOS status." },
      { status: 500 }
    );
  }
}
