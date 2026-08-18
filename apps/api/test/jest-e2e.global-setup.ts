import { execSync } from "child_process";

/**
 * Jest e2e globalSetup — runs once before any e2e test file executes.
 *
 * Points DATABASE_URL at a dedicated `dkr_portal_test` database (same Postgres instance as
 * docker-compose, different database) so e2e tests never touch the seeded dev data, then applies
 * migrations so the schema is guaranteed up to date. Override TEST_DATABASE_URL in CI if the test
 * Postgres instance lives elsewhere.
 */
export default function globalSetup(): void {
  const testDatabaseUrl =
    process.env.TEST_DATABASE_URL ??
    "postgresql://dkr:dkr_dev_password@localhost:5432/dkr_portal_test?schema=public";

  process.env.DATABASE_URL = testDatabaseUrl;

  execSync("npx prisma migrate deploy", {
    cwd: __dirname + "/..",
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
  });
}
