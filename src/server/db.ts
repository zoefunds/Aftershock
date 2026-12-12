import pg from "pg";
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

pg.types.setTypeParser(1184, (s: string) => new Date(s).toISOString());
const context = new AsyncLocalStorage<pg.PoolClient>();
const singleton = globalThis as typeof globalThis & {
  aftershockPool?: pg.Pool;
};
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_NOT_CONFIGURED");
  if (singleton.aftershockPool) return singleton.aftershockPool;
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 8,
    connectionTimeoutMillis: 12000,
    query_timeout: 45000,
  });
  pool.on("error", () => console.warn("Idle database connection closed"));
  singleton.aftershockPool = pool;
  return pool;
}
export async function rows<T extends pg.QueryResultRow = pg.QueryResultRow>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  return (await (context.getStore() ?? db()).query<T>(sql, params)).rows;
}
export async function first<T extends pg.QueryResultRow = pg.QueryResultRow>(
  sql: string,
  params: unknown[] = [],
) {
  return (await rows<T>(sql, params))[0];
}
export async function transaction<T>(
  fn: () => Promise<T>,
  repeatable = false,
): Promise<T> {
  if (context.getStore()) return fn();
  const client = await db().connect();
  try {
    await client.query(
      repeatable ? "BEGIN ISOLATION LEVEL REPEATABLE READ" : "BEGIN",
    );
    const value = await context.run(client, fn);
    await client.query("COMMIT");
    return value;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object")
    return (
      "{" +
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => JSON.stringify(k) + ":" + canonical(v))
        .join(",") +
      "}"
    );
  return JSON.stringify(value);
}
export const hash = (v: unknown) =>
  createHash("sha256").update(canonical(v)).digest("hex");
export async function migrate() {
  await transaction(async () => {
    await rows("select pg_advisory_xact_lock(62809940)");
    await rows(
      "CREATE TABLE IF NOT EXISTS schema_migrations(name text PRIMARY KEY,digest text NOT NULL,applied_at timestamptz NOT NULL DEFAULT now())",
    );
    const dir = join(process.cwd(), "db/migrations");
    for (const name of (await readdir(dir))
      .filter((n) => n.endsWith(".sql"))
      .sort()) {
      const sql = await readFile(join(dir, name), "utf8");
      const applied = await first(
        "select digest from schema_migrations where name=$1",
        [name],
      );
      if (applied) {
        if (applied.digest !== hash(sql)) throw new Error("MIGRATION_CHANGED");
        continue;
      }
      await rows(sql);
      await rows("insert into schema_migrations(name,digest) values($1,$2)", [
        name,
        hash(sql),
      ]);
    }
  });
}
export async function take(
  scope: string,
  unit: "minute" | "day" | "month" | "hour" | "quarterHour",
  limit: number,
) {
  const r = await first(
    "insert into rate_limits(scope,window_at,count) values($1,case when $2='quarterHour' then date_bin(interval '15 minutes',now(),'2000-01-01') else date_trunc($2,now(),'UTC') end,1) on conflict(scope,window_at) do update set count=rate_limits.count+1 where rate_limits.count<$3 returning count",
    [scope, unit, limit],
  );
  if (!r) throw new Error("RATE_LIMIT");
  return Number(r.count);
}
export async function health(
  provider: string,
  status: string,
  error: string | null = null,
) {
  await rows(
    "insert into provider_health(provider,last_attempt,last_success,status,error_code) values($1,now(),case when $2='ok' then now() end,$2,$3) on conflict(provider) do update set last_attempt=now(),last_success=coalesce(excluded.last_success,provider_health.last_success),status=excluded.status,error_code=excluded.error_code",
    [provider, status, error],
  );
}
export function limit(key: string, fallback: number, min: number, max: number) {
  const n = Number(process.env[key] || fallback);
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new Error("INVALID_CONFIGURATION");
  return n;
}
