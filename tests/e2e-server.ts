import { spawn } from "node:child_process";
import { isolatedDatabase } from "./database";
import { seed } from "./seed";
import { db, migrate } from "../src/server/db";
import { publish } from "../src/server/study";
import { passwordHash } from "../src/server/auth";
const isolated = await isolatedDatabase();
try {
  await migrate();
  const data = await seed();
  await publish(data.report.id, data.report.draft_digest, true);
  process.env.APP_URL = "http://127.0.0.1:3289";
  process.env.COINGECKO_API_KEY = "";
  process.env.ADMIN_PASSWORD_HASH = await passwordHash(
    "synthetic-e2e-operator",
  );
  const child = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3289",
    ],
    { env: { ...process.env, NODE_ENV: "production" }, stdio: "inherit" },
  );
  const stop = () => child.kill("SIGTERM");
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
  await new Promise((resolve) => child.on("exit", resolve));
} finally {
  await db().end();
  await isolated.dispose();
}
