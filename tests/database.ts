import { randomUUID } from "node:crypto";
import pg from "pg";
import { config } from "dotenv";
export async function isolatedDatabase() {
  config({ path: ".env.local", quiet: true });
  const url = new URL(
    process.env.TEST_DATABASE_URL || "postgresql://localhost/aftershock_test",
  );
  if (
    !url.pathname.endsWith("_test") ||
    !["localhost", "127.0.0.1", "::1"].includes(url.hostname) ||
    url.toString() === process.env.DATABASE_URL
  )
    throw new Error("DISPOSABLE_LOCAL_TEST_DATABASE_REQUIRED");
  const schema = "test_" + randomUUID().replaceAll("-", "");
  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  await admin.query("create schema " + schema);
  url.searchParams.set("options", "-c search_path=" + schema);
  process.env.DATABASE_URL = url.toString();
  process.env.DATABASE_DIRECT_URL = "";
  process.env.COINGECKO_API_KEY = "synthetic-test-only";
  process.env.SESSION_SECRET = randomUUID() + randomUUID();
  process.env.CRON_SECRET = randomUUID() + randomUUID();
  return {
    url: url.toString(),
    async dispose() {
      await admin.query("drop schema " + schema + " cascade");
      await admin.end();
    },
  };
}
