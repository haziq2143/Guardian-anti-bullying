import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { isSameOriginMutation } from "@/lib/security";

const MAX_TRUSTED_CONTACTS = 3;

const addTrustedContactSchema = z.object({
  email: z.string().trim().email("Valid GUARDIAN account email is required.").max(120),
  relationship: z
    .enum(["FAMILY", "LOCAL_FRIEND", "PARTNER", "OTHER"])
    .default("FAMILY"),
});

const removeTrustedContactSchema = z.object({
  id: z.string().trim().min(1),
});

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const [contacts, trustedBy] = await Promise.all([
    prisma.trustedContact.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        relationship: true,
        createdAt: true,
        contactUser: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.trustedContact.findMany({
      where: { contactUserId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        relationship: true,
        createdAt: true,
        owner: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  return NextResponse.json(
    { contacts, trustedBy, maxContacts: MAX_TRUSTED_CONTACTS },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin trusted contact changes are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = addTrustedContactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid trusted contact." },
      { status: 400 }
    );
  }

  const targetEmail = parsed.data.email.toLowerCase();
  if (targetEmail === user.email.toLowerCase()) {
    return NextResponse.json(
      { error: "You cannot add your own account as a trusted contact." },
      { status: 400 }
    );
  }

  const currentCount = await prisma.trustedContact.count({
    where: { ownerId: user.id },
  });
  const targetUser = await prisma.user.findUnique({
    where: { email: targetEmail },
    select: { id: true, name: true, email: true },
  });
  if (!targetUser) {
    return NextResponse.json(
      {
        error:
          "No GUARDIAN account matches that email. Ask your trusted person to register first.",
      },
      { status: 404 }
    );
  }

  const alreadyExists = await prisma.trustedContact.findUnique({
    where: {
      ownerId_contactUserId: {
        ownerId: user.id,
        contactUserId: targetUser.id,
      },
    },
  });
  if (!alreadyExists && currentCount >= MAX_TRUSTED_CONTACTS) {
    return NextResponse.json(
      {
        error: `You can save up to ${MAX_TRUSTED_CONTACTS} trusted contacts. Remove one before adding another.`,
      },
      { status: 409 }
    );
  }

  const contact = await prisma.trustedContact.upsert({
    where: {
      ownerId_contactUserId: {
        ownerId: user.id,
        contactUserId: targetUser.id,
      },
    },
    update: { relationship: parsed.data.relationship },
    create: {
      ownerId: user.id,
      contactUserId: targetUser.id,
      relationship: parsed.data.relationship,
    },
    select: {
      id: true,
      relationship: true,
      createdAt: true,
      contactUser: { select: { id: true, name: true, email: true } },
    },
  });

  await logAudit({
    actorId: user.id,
    action: "TRUSTED_CONTACT_ADDED",
    resourceType: "TrustedContact",
    resourceId: contact.id,
    outcome: "SUCCESS",
    metadata: { relationship: contact.relationship },
  });

  return NextResponse.json({ contact }, { status: 201 });
}

export async function DELETE(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin trusted contact changes are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = removeTrustedContactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Contact ID is required." }, { status: 400 });
  }

  const existing = await prisma.trustedContact.findUnique({
    where: { id: parsed.data.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Trusted contact not found." }, { status: 404 });
  }

  // Both the owner and the designated contact (opt-out) may remove the link.
  if (existing.ownerId !== user.id && existing.contactUserId !== user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  await prisma.trustedContact.delete({ where: { id: existing.id } });
  await logAudit({
    actorId: user.id,
    action:
      existing.ownerId === user.id
        ? "TRUSTED_CONTACT_REMOVED"
        : "TRUSTED_CONTACT_OPTED_OUT",
    resourceType: "TrustedContact",
    resourceId: existing.id,
    outcome: "SUCCESS",
  });

  return NextResponse.json({ ok: true });
}
