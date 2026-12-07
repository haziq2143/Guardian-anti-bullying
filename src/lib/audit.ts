import { prisma } from "./prisma";

export type AuditOutcome = "SUCCESS" | "DENIED" | "RATE_LIMITED";

/**
 * Writes an immutable audit log record without throwing on caller paths unless strictly needed.
 * Never store passwords, tokens, or raw non-authorized coordinates in metadata.
 */
export async function logAudit(params: {
  actorId?: string | null;
  action: string;
  resourceType: string;
  resourceId: string;
  outcome: AuditOutcome;
  metadata?: Record<string, unknown>;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        resourceType: params.resourceType,
        resourceId: params.resourceId,
        outcome: params.outcome,
        metadataJson: JSON.stringify(params.metadata ?? {}),
      },
    });
  } catch (err) {
    console.error("[AUDIT_LOG_FAILURE]", err);
  }
}
