import { z } from "zod";
import { rows, first, limit } from "./db";
import { address } from "../domain/schemas";
import { method } from "../domain/analytics";
import { eventById, type calculate } from "./investigation";
import { iso, sec } from "./ingestion";
import type { Observation, summarize } from "./study";
export const idSchema = z.uuid(),
  slugSchema = z.string().regex(/^[a-z0-9-]{1,120}$/);
const date = z.iso.datetime({ offset: true });
const filterSchema = z
  .object({
    period: z.enum(["24h", "7d"]).default("7d"),
    from: date.optional(),
    to: date.optional(),
    dex: z.string().max(80).optional(),
    kind: z.literal("liquidity_withdrawal").optional(),
    severity: z.enum(["large", "moderate"]).optional(),
    verification: z
      .enum([
        "not_checked",
        "unavailable",
        "found_success",
        "found_failed",
        "mismatch",
      ])
      .optional(),
    pool: address.optional(),
    q: z.string().trim().max(100).optional(),
    sort: z.enum(["latest", "magnitude"]).default("latest"),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: z.string().max(900).optional(),
  })
  .refine(
    (o) =>
      !o.from ||
      !o.to ||
      (sec(o.to) >= sec(o.from) && sec(o.to) - sec(o.from) <= 90 * 86400),
    "Invalid date range",
  );
export type FeedItem = {
  id: string;
  pool: string;
  name: string;
  mint: string;
  dex: string;
  t0: string;
  severity: string;
  as_of: string;
  status: string;
  usd: string;
  valuation_status: string;
  signature: string;
  rpc_status: string;
  response: string | null;
};
const encode = (v: unknown) =>
  Buffer.from(JSON.stringify(v)).toString("base64url");
function decode(cursor: string) {
  try {
    return JSON.parse(Buffer.from(cursor, "base64url").toString()) as unknown;
  } catch {
    throw new Error("INVALID_INPUT");
  }
}
export function plain(q: Record<string, string | string[] | undefined>) {
  return Object.fromEntries(
    Object.entries(q)
      .filter(([, v]) => typeof v === "string" && v !== "")
      .map(([k, v]) => [k, v as string]),
  );
}
export async function events(query: Record<string, string> = {}) {
  const f = filterSchema.parse(query),
    end = f.to ?? new Date().toISOString(),
    from = f.from ?? iso(sec(end) - (f.period === "24h" ? 86400 : 604800));
  if (sec(end) - sec(from) > 90 * 86400 || sec(end) < sec(from))
    throw new Error("INVALID_INPUT");
  const args: unknown[] = [from, end];
  const clauses = ["i.t0 between $1 and $2"];
  const add = (v: unknown, sql: string) => {
    args.push(v);
    clauses.push(sql.replaceAll("?", "$" + args.length));
  };
  if (f.pool) add(f.pool, "p.address=?");
  if (f.dex) add(f.dex, "p.dex=?");
  if (f.severity) add(f.severity, "i.severity=?");
  if (f.q)
    add(
      "%" + f.q.replace(/[\\%_]/g, "\\$&") + "%",
      "(p.name ilike ? or p.mint ilike ? or p.address ilike ?)",
    );
  if (f.verification) add(f.verification, "coalesce(r.status,'not_checked')=?");
  const sort = f.sort === "magnitude" ? "l.usd" : "i.t0";
  if (f.cursor) {
    const [key, id, mode] = z
      .tuple([z.string().max(160), idSchema, z.enum(["latest", "magnitude"])])
      .parse(decode(f.cursor));
    if (mode !== f.sort) throw new Error("INVALID_INPUT");
    if (mode === "latest") date.parse(key);
    else
      z.string()
        .regex(/^\d+(\.\d+)?$/)
        .parse(key);
    args.push(key, id);
    clauses.push(
      "(" + sort + ",i.id)<($" + (args.length - 1) + ",$" + args.length + ")",
    );
  }
  args.push(f.limit + 1);
  const list = await rows<FeedItem>(
    "select i.id,i.pool,p.name,p.mint,p.dex,i.t0,i.severity,i.as_of,i.status,l.usd,coalesce(v.valuation_status,'Unavailable') valuation_status,l.signature,coalesce(r.status,'not_checked') rpc_status,m.metrics->'raw'->>'value' response from investigations i join pools p on p.address=i.pool join liquidity_events l using(pool,provider_id) left join event_valuations v using(pool,provider_id) left join rpc_transactions r on r.signature=l.signature left join investigation_metrics m on m.investigation=i.id and m.horizon=1800 where " +
      clauses.join(" and ") +
      " order by " +
      sort +
      " desc,i.id desc limit $" +
      args.length,
    args,
  );
  const items = list.slice(0, f.limit),
    last = items.at(-1);
  return {
    items,
    nextCursor:
      list.length > f.limit && last
        ? encode([f.sort === "magnitude" ? last.usd : last.t0, last.id, f.sort])
        : null,
  };
}
export async function status() {
  const cadence = limit("LIQUIDITY_POLL_INTERVAL_MIN", 15, 5, 1440);
  const providers = await rows<{
    provider: string;
    last_attempt: string;
    last_success: string | null;
    status: string;
    error_code: string | null;
  }>(
    "select provider,last_attempt,last_success,status,error_code from provider_health order by provider",
  );
  const liquidityCoverage = await first<{
    eligible: number;
    observed: number;
    recent: number;
    oldest: string | null;
    newest: string | null;
  }>(
    `select count(*)::int eligible,count(w.hi)::int observed,
      count(*) filter(where w.hi>=now()-$1::int*interval '2 minutes')::int recent,
      min(w.hi) oldest,max(w.hi) newest
     from pools p join protocols d on d.id=p.dex
     left join lateral (
       select max(hi) hi from coverage_windows
       where scope=p.address and kind='liquidity' and status='complete'
     ) w on true
     where p.active and d.direct_events`,
    [cadence],
  );
  const marketCoverage = await first<{
    pools: number;
    fresh_snapshots: number;
    priced_pools: number;
    complete_trade_pools: number;
    partial_trade_pools: number;
    mints: number;
    checked_mints: number;
    counted_mints: number;
  }>(
    `with active as (
       select p.address,p.mint,
         exists(select 1 from pool_snapshots s where s.pool=p.address and s.captured_at>=now()-interval '1 hour') fresh_snapshot,
         exists(select 1 from candles c where c.pool=p.address and c.mint=p.mint and c.start_at>=now()-interval '7 days') priced,
         (select w.status from coverage_windows w where w.scope=p.address and w.kind='trades' order by w.hi desc,w.created_at desc limit 1) trade_status
       from pools p where p.active
     ), mints as (select distinct mint from active)
     select (select count(*)::int from active) pools,
       (select count(*) filter(where fresh_snapshot)::int from active) fresh_snapshots,
       (select count(*) filter(where priced)::int from active) priced_pools,
       (select count(*) filter(where trade_status='complete')::int from active) complete_trade_pools,
       (select count(*) filter(where trade_status='partial')::int from active) partial_trade_pools,
       (select count(*)::int from mints) mints,
       (select count(*)::int from mints m where exists(select 1 from holder_observations h where h.mint=m.mint)) checked_mints,
       (select count(*)::int from mints m where exists(select 1 from holder_observations h where h.mint=m.mint and h.holders is not null)) counted_mints`,
  );
  const counters = await first<{
    monitored: number;
    discovered: number;
    last_snapshot: string | null;
    last_liquidity: string | null;
    failed: number;
    running: number;
    due: number;
  }>(
    "select (select count(*)::int from pools where active) monitored,(select count(*)::int from pools) discovered,(select max(captured_at) from pool_snapshots) last_snapshot,(select max(hi) from coverage_windows where kind='liquidity' and status='complete') last_liquidity,(select count(*)::int from jobs where status='failed') failed,(select count(*)::int from jobs where status='running') running,(select count(*)::int from jobs where status='queued' and run_after<=now()) due",
  );
  const asOf = counters.last_liquidity as string | null;
  return {
    providers,
    ...counters,
    liquidityCoverage,
    marketCoverage,
    asOf,
    freshness: !process.env.COINGECKO_API_KEY
      ? "setup required"
      : liquidityCoverage.eligible === 0
        ? "market monitoring only"
        : liquidityCoverage.observed === 0
          ? "awaiting collection"
          : liquidityCoverage.recent === 0
            ? "historical snapshot"
            : liquidityCoverage.recent < liquidityCoverage.eligible
              ? "partial liquidity coverage"
              : "periodically refreshed",
    cadence,
    method,
    configured: !!process.env.COINGECKO_API_KEY,
  };
}
export async function reports(q = "", limit = 20, cursor?: string) {
  const boundary = cursor
    ? z.tuple([date, idSchema]).parse(decode(cursor))
    : null;
  const items = await rows<{
    id: string;
    slug: string;
    latest: number;
    title: string;
    study: string;
    published_at: string;
    as_of: string;
    n: number;
  }>(
    "select r.id,r.study,r.slug,r.latest,v.payload->>'title' title,v.published_at,s.as_of,(s.result->>'uniqueTokens')::int n from reports r join report_versions v on v.report=r.id and v.version=r.latest join study_runs s on s.id=r.study where v.payload->>'title' ilike $1 and ($2::timestamptz is null or (v.published_at,r.id)<($2,$3::uuid)) order by v.published_at desc,r.id desc limit $4",
    [
      "%" + q.slice(0, 100) + "%",
      boundary?.[0] ?? null,
      boundary?.[1] ?? null,
      limit + 1,
    ],
  );
  const last = items[limit - 1];
  return {
    items: items.slice(0, limit),
    nextCursor:
      items.length > limit ? encode([last.published_at, last.id]) : null,
  };
}
export async function overview(
  period: "24h" | "7d",
  dex = "",
  mode: "reported" | "screened" | "validated" = "reported",
) {
  const [health, featured, feed] = await Promise.all([
    status(),
    reports("", 1),
    events({ period, dex, limit: "6" }),
  ]);
  const to = new Date().toISOString(),
    lo = iso(sec(to) - (period === "24h" ? 86400 : 604800));
  const scope = mode === "reported" ? "liquidity_events" : "event_valuations";
  const included =
    mode === "validated"
      ? " and l.valuation_status='Validated'"
      : mode === "screened"
        ? " and l.valuation_status<>'Flagged'"
        : "";
  const amount = mode === "validated" ? "l.reconciled_usd" : "l.usd";
  const kpis = await first(
    `select count(*)::int events,sum(${amount}) withdrawals,((select count(*) from reports where latest>0)+(select count(*) from market_publications))::int publications from investigations i join ${scope} l using(pool,provider_id) join pools p on p.address=i.pool where i.t0 between $1 and $2 and ($3='' or p.dex=$3)${included}`,
    [lo, to, dex],
  );
  const step = period === "24h" ? 3600 : 21600;
  const flow = await rows<{
    t: string;
    adds: string | null;
    removes: string | null;
    count: number;
  }>(
    `select date_bin(make_interval(secs=>$3),l.t,'2000-01-01') as t,
     sum(${amount}) filter(where l.kind='add')::text adds,
     sum(${amount}) filter(where l.kind='remove')::text removes,count(*)::int count
     from ${scope} l join pools p on p.address=l.pool where l.t between $1 and $2 and ($4='' or p.dex=$4)${included} group by 1 order by 1`,
    [lo, to, step, dex],
  );
  return {
    health,
    kpis,
    featured: featured.items[0] ?? null,
    feed: feed.items,
    flow,
    step,
    from: lo,
    to,
  };
}
export async function findPools(q = "", cursor?: string, size = 30) {
  const bound = cursor ? address.parse(decode(cursor)) : "";
  const list = await rows<{
    address: string;
    mint: string;
    name: string;
    dex: string;
    active: boolean;
  }>(
    "select address,mint,name,dex,active from pools where address>$1 and (name ilike $2 or address ilike $2 or mint ilike $2) order by address limit $3",
    [bound, "%" + q.slice(0, 100) + "%", size + 1],
  );
  return {
    items: list.slice(0, size),
    nextCursor: list.length > size ? encode(list[size - 1].address) : null,
  };
}
export async function poolDetail(addr: string) {
  address.parse(addr);
  const p = await first(
    "select address,mint,quote,name,dex,created_at,discovered_at,active from pools where address=$1",
    [addr],
  );
  if (!p) return null;
  const [snapshot, related, siblings, recent] = await Promise.all([
    first(
      "select captured_at,reserve,price,volume,transactions from base_market_snapshots where pool=$1 order by captured_at desc limit 1",
      [addr],
    ),
    events({ pool: addr, limit: "10" }),
    rows(
      "select name,address,dex from pools where mint=$1 and address<>$2 order by address limit 8",
      [p.mint, addr],
    ),
    rows(
      `select * from ((select t,signature,usd,case kind when 'add' then 'Liquidity addition' else 'Liquidity removal' end kind from liquidity_events where pool=$1 and t>=now()-interval '7 days' order by t desc limit 4) union all (select t,signature,usd,'Trade' kind from trades where pool=$1 and t>=now()-interval '7 days' order by t desc limit 4)) a order by t desc limit 4`,
      [addr],
    ),
  ]);
  return { pool: p, snapshot, events: related.items, siblings, recent };
}
export async function bars(addr: string, lo: string, hi: string) {
  return rows<{
    time: number;
    open: string;
    high: string;
    low: string;
    close: string;
    volume: string;
  }>(
    "select extract(epoch from start_at)::int time,o as open,h as high,l as low,c as close,v as volume from candles where mint=(select mint from pools where address=$1) and seconds=300 and pool=$1 and start_at>=$2 and start_at+interval '5 minutes'<=$3 order by start_at limit 1500",
    [addr, lo, hi],
  );
}
export type Marker = {
  id: string;
  time: string;
  kind: string;
  usd: string | null;
  signature: string;
  source: string;
};
export async function replay(id: string, preset = "6h") {
  const e = await eventById(idSchema.parse(id));
  if (!e) return null;
  const h = { "30m": 1800, "1h": 3600, "6h": 21600, "24h": 86400 }[
    z.enum(["30m", "1h", "6h", "24h"]).parse(preset)
  ];
  const t = sec(e.t0),
    lo = iso(t - 3600),
    hi = iso(Math.max(t, Math.min(sec(e.as_of), t + h)));
  const [candles, flow, trades, benchmark, reserves] = await Promise.all([
    bars(e.pool, lo, hi),
    rows<Marker>(
      "select provider_id as id,t as time,kind,usd,signature,source_id as source from liquidity_events where pool=$1 and t between $2 and $3 order by t,provider_id limit 200",
      [e.pool, lo, hi],
    ),
    rows<Marker>(
      "select provider_id as id,t as time,'trade' as kind,usd,signature,source_id as source from trades where pool=$1 and t between $2 and $3 order by t,provider_id limit 100",
      [e.pool, lo, hi],
    ),
    rows<{ t: string; price: string }>(
      "select t,price from benchmark_points where t between $1 and $2 order by t limit 1500",
      [lo, hi],
    ),
    rows<{ t: string; reserve: string }>(
      "select captured_at t,reserve from pool_snapshots where pool=$1 and captured_at between $2 and $3 and reserve is not null order by captured_at limit 1500",
      [e.pool, lo, hi],
    ),
  ]);
  return {
    lo,
    hi,
    t0: e.t0,
    trigger: e.provider_id,
    candles,
    markers: [...flow, ...trades].sort(
      (a, b) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id),
    ),
    benchmark,
    reserves,
    tradeMarkerCap: 100,
  };
}
export async function detail(id: string) {
  const e = await eventById(idSchema.parse(id));
  if (!e) return null;
  const [m, coverage, related] = await Promise.all([
    rows<{ metrics: Awaited<ReturnType<typeof calculate>>[number] }>(
      "select metrics from investigation_metrics where investigation=$1 order by horizon",
      [id],
    ),
    rows(
      "select kind,lo,hi,status,reason from coverage_windows where scope=$1 and lo<=$2::timestamptz+interval '1 day' and hi>=$2::timestamptz-interval '1 hour' order by lo desc limit 50",
      [e.pool, e.t0],
    ),
    rows(
      "select id,t0,severity from investigations where pool=$1 and id<>$2 order by t0 desc limit 5",
      [e.pool, id],
    ),
  ]);
  return { event: e, metrics: m.map((x) => x.metrics), coverage, related };
}
export async function studies() {
  return rows<{
    id: string;
    as_of: string;
    n: number;
    digest: string;
    slug: string;
  }>(
    "select s.id,s.as_of,(s.result->>'uniqueTokens')::int n,s.digest,r.slug from study_runs s join reports r on r.study=s.id and r.latest>0 order by s.as_of desc limit 50",
  );
}
export async function study(id: string, privateRead = false) {
  const s = await first(
    "select s.id,s.params,s.as_of,s.digest,s.result,s.inputs->'observations' as obs,r.slug from study_runs s left join reports r on r.study=s.id where s.id=$1 and ($2 or r.latest>0)",
    [idSchema.parse(id), privateRead],
  );
  if (!s) return null;
  return {
    id: s.id as string,
    params: s.params,
    asOf: s.as_of as string,
    digest: s.digest as string,
    result: s.result as {
      discovered: number;
      monitored: number;
      uniqueTokens: number;
      qualifying: number;
      excluded: number;
      summary: ReturnType<typeof summarize>;
      limits: string[];
    },
    observations: (s.obs as Observation[]).map((o) => ({
      id: o.id,
      name: o.name,
      t0: o.t0,
      usd: o.usd,
    })),
    slug: s.slug as string | null,
  };
}
export async function report(slug: string, version?: number) {
  return first(
    "select r.number,r.slug,r.latest,v.version,v.digest,v.published_at,v.payload from reports r join report_versions v on v.report=r.id where r.slug=$1 and v.version=coalesce($2,r.latest)",
    [slugSchema.parse(slug), version ?? null],
  );
}
