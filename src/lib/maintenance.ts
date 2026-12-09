import { prisma } from "./prisma";

/**
 * How long an abandoned rate-limit window is kept after it stops mattering.
 * A bucket only needs to survive its own window; the grace period keeps
 * diagnostics around briefly without letting the table grow unbounded.
 */
const RATE_LIMIT_RETENTION_MS = 24 * 60 * 60 * 1000;

export interface PruneResult {
  expiredSessions: number;
  staleRateLimitBuckets: number;
}

/**
 * Removes auth and rate-limit rows that can no longer affect behavior.
 * Safe to call repeatedly; never touches active sessions or live buckets.
 */
export async function pruneExpiredSecurityRecords(
  now: Date = new Date()
): Promise<PruneResult> {
  const [sessions, buckets] = await Promise.all([
    prisma.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.rateLimitBucket.deleteMany({
      where: {
        windowStart: { lt: new Date(now.getTime() - RATE_LIMIT_RETENTION_MS) },
      },
    }),
  ]);

  return {
    expiredSessions: sessions.count,
    staleRateLimitBuckets: buckets.count,
  };
}
