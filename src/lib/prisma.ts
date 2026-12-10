import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  sqliteConfigured: boolean | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

// Enable SQLite WAL mode and a generous busy timeout so concurrent SSE polls,
// registrations, and writes do not contend on file locks.
if (
  !globalForPrisma.sqliteConfigured &&
  (process.env.DATABASE_URL ?? "").startsWith("file:")
) {
  globalForPrisma.sqliteConfigured = true;
  void prisma
    .$queryRawUnsafe("PRAGMA journal_mode = WAL;")
    .then(() => prisma.$queryRawUnsafe("PRAGMA busy_timeout = 10000;"))
    .catch(() => {});
}

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
