import { prisma } from "./prisma";
import { pruneExpiredSecurityRecords } from "./maintenance";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const PRUNE_INTERVAL_MS = 60 * 60 * 1000;
let nextPruneAt = 0;
let pruneInFlight: Promise<void> | null = null;

/**
 * Opportunistic upkeep so abandoned rate-limit buckets and expired sessions
 * do not accumulate forever. Runs at most once per hour per server process.
 */
async function maybePruneExpiredRecords(): Promise<void> {
  if (Date.now() < nextPruneAt) return;

  if (!pruneInFlight) {
    pruneInFlight = pruneExpiredSecurityRecords()
      .then(() => {
        nextPruneAt = Date.now() + PRUNE_INTERVAL_MS;
      })
      .catch((err) => {
        console.error("[SECURITY_PRUNE_FAILURE]", err);
      })
      .finally(() => {
        pruneInFlight = null;
      });
  }

  await pruneInFlight;
}

/**
 * Read-only check for whether an existing rate-limit bucket is already
 * exhausted without incrementing the counter.
 */
export async function isRateLimited(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<boolean> {
  const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });
  if (!existing) return false;
  if (Date.now() - existing.windowStart.getTime() >= windowMs) return false;
  return existing.count >= maxRequests;
}

/**
 * Persistent fixed-window rate limiter backed by SQLite/Prisma so limits hold
 * across route handlers and server restarts.
 */
export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  await maybePruneExpiredRecords();

  const now = new Date();
  const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });

  if (!existing || now.getTime() - existing.windowStart.getTime() >= windowMs) {
    await prisma.rateLimitBucket.upsert({
      where: { key },
      update: { count: 1, windowStart: now },
      create: { key, count: 1, windowStart: now },
    });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= maxRequests) {
    const elapsed = now.getTime() - existing.windowStart.getTime();
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - elapsed) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  const updated = await prisma.rateLimitBucket.update({
    where: { key },
    data: { count: { increment: 1 } },
  });

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - updated.count),
    retryAfterSeconds: Math.ceil(
      (windowMs - (now.getTime() - existing.windowStart.getTime())) / 1000
    ),
  };
}
