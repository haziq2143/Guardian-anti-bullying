import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const createEntrySchema = z.object({
  mood: z.enum(["VERY_HARD", "HARD", "OKAY", "GOOD", "GREAT"]),
  journal: z.string().trim().max(5000).default(""),
});

const deleteEntrySchema = z
  .object({
    id: z.string().trim().min(1).max(100).optional(),
    deleteAll: z.boolean().optional(),
  })
  .refine((value) => value.deleteAll === true || Boolean(value.id), {
    message: "An entry ID or deleteAll confirmation is required.",
  });

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const entries = await prisma.recoveryEntry.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    { entries },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const limit = await checkRateLimit(`recovery:create:${user.id}`, 40, 24 * 60 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Daily check-in limit reached. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const parsed = createEntrySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid recovery entry." },
        { status: 400 }
      );
    }

    const entry = await prisma.recoveryEntry.create({
      data: {
        userId: user.id,
        mood: parsed.data.mood,
        journal: parsed.data.journal,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "RECOVERY_ENTRY_CREATED",
      resourceType: "RecoveryEntry",
      resourceId: entry.id,
      outcome: "SUCCESS",
      metadata: { hasJournal: Boolean(entry.journal) },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save your private recovery entry." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const parsed = deleteEntrySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid delete request." },
        { status: 400 }
      );
    }

    if (parsed.data.deleteAll === true) {
      const deleted = await prisma.recoveryEntry.deleteMany({
        where: { userId: user.id },
      });
      await logAudit({
        actorId: user.id,
        action: "RECOVERY_ENTRIES_DELETED",
        resourceType: "RecoveryEntry",
        resourceId: user.id,
        outcome: "SUCCESS",
        metadata: { count: deleted.count },
      });
      return NextResponse.json({ deleted: deleted.count });
    }

    const entryId = parsed.data.id;
    if (!entryId) {
      return NextResponse.json({ error: "A valid entry ID is required." }, { status: 400 });
    }

    const deleted = await prisma.recoveryEntry.deleteMany({
      where: { id: entryId, userId: user.id },
    });
    if (!deleted.count) {
      return NextResponse.json({ error: "Recovery entry not found." }, { status: 404 });
    }

    await logAudit({
      actorId: user.id,
      action: "RECOVERY_ENTRY_DELETED",
      resourceType: "RecoveryEntry",
      resourceId: entryId,
      outcome: "SUCCESS",
    });
    return NextResponse.json({ deleted: deleted.count });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete recovery entry." },
      { status: 500 }
    );
  }
}
