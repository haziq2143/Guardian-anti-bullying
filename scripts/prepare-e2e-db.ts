import { execSync } from "node:child_process";

/**
 * Prepares an isolated SQLite database for Playwright tests.
 * Never touches the developer's prisma/dev.db.
 */
const env = {
  ...process.env,
  DATABASE_URL: "file:./e2e.db",
  SESSION_SECRET: "guardian-e2e-session-secret-0123456789",
  EVIDENCE_STORAGE: "local",
};

function run(command: string) {
  execSync(command, { env, stdio: "inherit" });
}

run("npx prisma db push --skip-generate --force-reset");
run("npm run db:seed");

console.log("E2E database prepared at prisma/e2e.db");
