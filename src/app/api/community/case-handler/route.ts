import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginMutation } from "@/lib/security";
import { GENERAL_COMMUNITY_SCOPE } from "@/lib/constants";
import { newEvidenceStoredName, storeEvidence } from "@/lib/evidence-storage";

const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB

function isValidLinkedinUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return host === "linkedin.com" || host === "www.linkedin.com";
  } catch {
    return false;
  }
}

function isValidHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isPdfMagicBytes(buf: Buffer): boolean {
  return (
    buf.length >= 5 &&
    buf[0] === 0x25 && // %
    buf[1] === 0x50 && // P
    buf[2] === 0x44 && // D
    buf[3] === 0x46 && // F
    buf[4] === 0x2d // -
  );
}

const caseHandlerApplySchema = z.object({
  organization: z
    .string()
    .trim()
    .min(3, "Institution or organization affiliation is required (min 3 chars).")
    .max(160),
  linkedinUrl: z
    .string()
    .trim()
    .max(300)
    .refine(
      isValidLinkedinUrl,
      "A valid LinkedIn profile URL (https://www.linkedin.com/in/...) is required."
    ),
  portfolioUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default("")
    .refine(
      (val) => val === "" || isValidHttpsUrl(val),
      "Portfolio / certification link must be a valid https:// URL."
    ),
  licenseNumber: z.string().trim().max(120).optional().default(""),
  referenceName: z
    .string()
    .trim()
    .min(3, "Supervisor or institutional reference name is required (min 3 chars).")
    .max(120),
  referenceContact: z
    .string()
    .trim()
    .min(5, "Supervisor email or institutional phone number is required.")
    .max(160),
  background: z
    .string()
    .trim()
    .min(20, "Please describe your counseling, HR, or protection background (min 20 chars).")
    .max(1200),
  motivation: z
    .string()
    .trim()
    .min(20, "Please explain your motivation and ethical commitment (min 20 chars).")
    .max(1200),
  requestedScope: z
    .string()
    .trim()
    .max(60)
    .optional()
    .default(GENERAL_COMMUNITY_SCOPE),
  confidentialityAcknowledged: z.literal(true, {
    message:
      "You must accept the confidentiality, non-retaliation, and trauma-informed case handling pledge.",
  }),
});

function normalizeScope(input: string | undefined): string {
  const cleaned = (input ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  return cleaned || GENERAL_COMMUNITY_SCOPE;
}

function serializeOwnApplication(app: {
  id: string;
  organization: string;
  linkedinUrl: string;
  portfolioUrl: string;
  licenseNumber: string;
  referenceName: string;
  referenceContact: string;
  cvOriginalName: string | null;
  cvStoredName: string | null;
  cvSizeBytes: number | null;
  cvSha256: string | null;
  background: string;
  motivation: string;
  requestedScope: string;
  status: string;
  reviewNote: string;
  appliedAt: Date;
  reviewedAt: Date | null;
}) {
  return {
    id: app.id,
    organization: app.organization,
    linkedinUrl: app.linkedinUrl,
    portfolioUrl: app.portfolioUrl,
    licenseNumber: app.licenseNumber,
    referenceName: app.referenceName,
    referenceContact: app.referenceContact,
    hasCv: Boolean(app.cvStoredName),
    cvOriginalName: app.cvOriginalName,
    cvSizeBytes: app.cvSizeBytes,
    cvSha256: app.cvSha256,
    background: app.background,
    motivation: app.motivation,
    requestedScope: app.requestedScope,
    status: app.status,
    reviewNote: app.reviewNote,
    appliedAt: app.appliedAt,
    reviewedAt: app.reviewedAt,
  };
}

export async function GET(req: Request) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const application = await prisma.caseHandlerApplication.findUnique({
    where: { userId: user.id },
  });

  return NextResponse.json(
    {
      application: application ? serializeOwnApplication(application) : null,
      currentRole: user.role,
      currentScope: user.institutionScope,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Cross-origin application submissions are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (user.role === "CASE_HANDLER") {
    return NextResponse.json(
      { error: "Your account already holds the Case Handler role." },
      { status: 409 }
    );
  }
  if (user.role !== "MEMBER") {
    return NextResponse.json(
      {
        error:
          "Administrative roles (Community Leader / Super Admin) cannot apply separately as Case Handler.",
      },
      { status: 403 }
    );
  }

  const burstLimit = await checkRateLimit(
    `case-handler:apply:burst:${user.id}`,
    15,
    10 * 60_000
  );
  if (!burstLimit.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${burstLimit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const existing = await prisma.caseHandlerApplication.findUnique({
    where: { userId: user.id },
  });
  if (existing && (existing.status === "PENDING" || existing.status === "APPROVED")) {
    return NextResponse.json(
      { error: "A Case Handler application is already pending or approved." },
      { status: 409 }
    );
  }

  const contentType = req.headers.get("content-type") ?? "";
  let rawPayload: unknown;
  let cvFile: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    try {
      const form = await req.formData();
      const payloadText = form.get("payload");
      if (typeof payloadText !== "string") {
        return NextResponse.json(
          { error: "Missing application payload." },
          { status: 400 }
        );
      }
      rawPayload = JSON.parse(payloadText);
      const uploaded = form.get("cv");
      if (uploaded instanceof File && uploaded.size > 0) {
        cvFile = uploaded;
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid multipart application submission." },
        { status: 400 }
      );
    }
  } else {
    try {
      rawPayload = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
  }

  const parsed = caseHandlerApplySchema.safeParse(rawPayload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid Case Handler application.",
      },
      { status: 400 }
    );
  }

  // CV PDF is mandatory unless reapplying with an already stored valid CV.
  let cvOriginalName = existing?.cvOriginalName ?? null;
  let cvStoredName = existing?.cvStoredName ?? null;
  let cvMimeType = existing?.cvMimeType ?? null;
  let cvSizeBytes = existing?.cvSizeBytes ?? null;
  let cvSha256 = existing?.cvSha256 ?? null;

  if (!cvFile && !cvStoredName) {
    return NextResponse.json(
      { error: "A CV / professional credential document (PDF, max 5 MB) is required." },
      { status: 400 }
    );
  }

  if (cvFile) {
    if (cvFile.type !== "application/pdf") {
      return NextResponse.json(
        { error: "CV upload must be a valid PDF file (.pdf)." },
        { status: 400 }
      );
    }
    if (cvFile.size > MAX_CV_BYTES) {
      return NextResponse.json(
        { error: "CV PDF exceeds the 5 MB file size limit." },
        { status: 400 }
      );
    }
    const bytes = Buffer.from(await cvFile.arrayBuffer());
    if (!isPdfMagicBytes(bytes)) {
      return NextResponse.json(
        { error: "Uploaded file failed PDF header verification. Please upload a real PDF." },
        { status: 400 }
      );
    }

    const storedName = newEvidenceStoredName("pdf");
    const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
    await storeEvidence({
      storedName,
      bytes,
      mimeType: "application/pdf",
    });

    cvOriginalName = cvFile.name.replace(/[^\w.\-() ]+/g, "_").slice(0, 120);
    cvStoredName = storedName;
    cvMimeType = "application/pdf";
    cvSizeBytes = bytes.byteLength;
    cvSha256 = sha256;
  }

  const dailyLimit = await checkRateLimit(
    `case-handler:apply:${user.id}`,
    5,
    24 * 60 * 60_000
  );
  if (!dailyLimit.allowed) {
    return NextResponse.json(
      { error: `Application limit reached. Try again in ${dailyLimit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const requestedScope = normalizeScope(parsed.data.requestedScope);
  const now = new Date();

  const application = existing
    ? await prisma.caseHandlerApplication.update({
        where: { id: existing.id },
        data: {
          organization: parsed.data.organization,
          linkedinUrl: parsed.data.linkedinUrl,
          portfolioUrl: parsed.data.portfolioUrl,
          licenseNumber: parsed.data.licenseNumber,
          referenceName: parsed.data.referenceName,
          referenceContact: parsed.data.referenceContact,
          cvOriginalName,
          cvStoredName,
          cvMimeType,
          cvSizeBytes,
          cvSha256,
          background: parsed.data.background,
          motivation: parsed.data.motivation,
          requestedScope,
          confidentialityAck: true,
          status: "PENDING",
          reviewNote: "",
          reviewedById: null,
          reviewedAt: null,
          appliedAt: now,
        },
      })
    : await prisma.caseHandlerApplication.create({
        data: {
          userId: user.id,
          organization: parsed.data.organization,
          linkedinUrl: parsed.data.linkedinUrl,
          portfolioUrl: parsed.data.portfolioUrl,
          licenseNumber: parsed.data.licenseNumber,
          referenceName: parsed.data.referenceName,
          referenceContact: parsed.data.referenceContact,
          cvOriginalName,
          cvStoredName,
          cvMimeType,
          cvSizeBytes,
          cvSha256,
          background: parsed.data.background,
          motivation: parsed.data.motivation,
          requestedScope,
          confidentialityAck: true,
        },
      });

  await logAudit({
    actorId: user.id,
    action: "CASE_HANDLER_APPLICATION_SUBMITTED",
    resourceType: "CaseHandlerApplication",
    resourceId: application.id,
    outcome: "SUCCESS",
    metadata: {
      requestedScope,
      organization: application.organization,
      hasCv: Boolean(application.cvStoredName),
      cvSha256: application.cvSha256,
    },
  });

  return NextResponse.json(
    { application: serializeOwnApplication(application) },
    { status: 201 }
  );
}
