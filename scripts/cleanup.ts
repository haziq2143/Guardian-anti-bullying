import { prisma } from "../src/lib/prisma";
import { pruneExpiredSecurityRecords } from "../src/lib/maintenance";

/**
 * Manual maintenance entry point. The app also prunes opportunistically from
 * the rate limiter once per hour, but this script is useful for cron or ops.
 */
async function main() {
  const result = await pruneExpiredSecurityRecords();
  console.log(
    `Pruned ${result.expiredSessions} expired session(s) and ${result.staleRateLimitBuckets} stale rate-limit bucket(s).`
  );
}

main()
  .catch((error) => {
    console.error("[SECURITY_PRUNE_FAILED]", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
