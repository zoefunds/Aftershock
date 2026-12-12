import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { passwordHash } from "../src/server/auth";

const secret = () => randomBytes(32).toString("hex");
const pass = secret(),
  operator = secret();
const port = process.env.AFTERSHOCK_DB_PORT || "5432";
if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535)
  throw new Error("Invalid AFTERSHOCK_DB_PORT");
const db =
  "postgresql://aftershock:" + pass + "@127.0.0.1:" + port + "/aftershock";
const values: Record<string, string> = {
  POSTGRES_PASSWORD: pass,
  POSTGRES_PORT: port,
  DATABASE_URL: db,
  TEST_DATABASE_URL: db + "_test",
  ADMIN_PASSWORD_HASH: await passwordHash(operator),
  SESSION_SECRET: secret(),
  CRON_SECRET: secret(),
};
const template = await readFile(".env.example", "utf8");
const contents = template
  .split("\n")
  .map((line) => {
    const key = line.split("=")[0];
    return Object.hasOwn(values, key) ? key + "=" + values[key] : line;
  })
  .join("\n");
await mkdir(".local", { recursive: true, mode: 0o700 });
try {
  await writeFile(".env.local", contents, { flag: "wx", mode: 0o600 });
} catch (e) {
  if ((e as NodeJS.ErrnoException).code === "EEXIST") {
    console.error(".env.local already exists. Use the existing configuration.");
    process.exit(1);
  }
  throw e;
}
try {
  await writeFile(".local/operator-password", operator + "\n", {
    flag: "wx",
    mode: 0o600,
  });
} catch (e) {
  await unlink(".env.local");
  throw e;
}
console.log(
  "Created private .env.local and .local/operator-password. Add your Analyst key to COINGECKO_API_KEY for live collection.",
);
