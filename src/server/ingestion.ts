import { z } from "zod";
import { poolSchema } from "../domain/schemas";
import { cg, resolveDex, ProviderError } from "./provider";
import { rows, first, transaction, hash, limit } from "./db";
import { enqueue } from "./queue";
const day = 86400;
export const sec = (iso: string) => Math.floor(Date.parse(iso) / 1000);
export const iso = (s: number) => new Date(s * 1000).toISOString();
export async function coverage(
  scope: string,
  kind: string,
  lo: number,
  hi: number,
  status: string,
  reason: string | null,
  sources: string[],
) {
  await rows(
    "insert into coverage_windows(scope,kind,lo,hi,status,reason,source_ids) values($1,$2,$3,$4,$5,$6,$7) on conflict(scope,kind,lo,hi) do update set status=excluded.status,reason=excluded.reason,source_ids=excluded.source_ids",
    [scope, kind, iso(lo), iso(hi), status, reason, sources],
  );
}
async function savePool(
  p: z.infer<typeof poolSchema>,
  source: string,
  at: string,
) {
  const a = p.attributes,
    r = p.relationships;
  const [base, quote] = [r.base_token.data.id, r.quote_token.data.id];
  const symbols = a.name.split(" / ");
  await rows(
    "insert into tokens(mint,symbol) values($1,$2),($3,$4) on conflict(mint) do nothing",
    [base, symbols[0] ?? null, quote, symbols[1] ?? null],
  );
  await rows(
    "insert into pools(address,dex,mint,quote,name,created_at,source_id) values($1,$2,$3,$4,$5,$6,$7) on conflict(address) do update set name=excluded.name,source_id=excluded.source_id",
    [
      a.address,
      r.dex.data.id,
      base,
      quote,
      a.name,
      a.pool_created_at ?? null,
      source,
    ],
  );
  await rows(
    "insert into pool_snapshots(pool,bucket,captured_at,reserve,price,volume,transactions,source_id) values($1,date_bin(interval '5 minutes',$2::timestamptz,'2000-01-01'),$2,$3,nullif($4::numeric,0),$5,$6,$7) on conflict(pool,bucket) do nothing",
    [
      a.address,
      at,
      a.reserve_in_usd,
      a.base_token_price_usd,
      a.volume_usd.h24,
      a.transactions?.h24 ?? null,
      source,
    ],
  );
}
export async function discover(bucket: string) {
  const existing = await first(
    "select id from monitor_cohorts where as_of=$1",
    [bucket],
  );
  if (existing) return { cohort: existing.id };
  const dex = await resolveDex(),
    all = new Map<
      string,
      { p: z.infer<typeof poolSchema>; source: string; at: string }
    >();
  for (let page = 1; page <= 6; page++) {
    const packet = await cg.discover(dex, page);
    for (const p of packet.value.data)
      if (p.relationships.dex.data.id === dex && !all.has(p.attributes.address))
        all.set(p.attributes.address, {
          p,
          source: packet.source,
          at: packet.at,
        });
    if (packet.value.data.length < 20) break;
  }
  if (!all.size) throw new ProviderError("DISCOVERY_EMPTY");
  const max = limit("MONITOR_POOL_LIMIT", 40, 1, 250);
  return transaction(async () => {
    const cohort = await first(
      "insert into monitor_cohorts(as_of,criteria) values($1,$2) on conflict(as_of) do nothing returning id",
      [
        bucket,
        {
          network: "solana",
          dex,
          sort: "h24_volume_usd_desc",
          pageCap: 6,
          limit: max,
          primaryPool: "first discovered per base mint",
          prospective: false,
        },
      ],
    );
    if (!cohort) return {};
    await rows("update pools set active=false where active");
    const mints = new Set<string>();
    let rank = 0;
    for (const { p, source, at } of all.values()) {
      await savePool(p, source, at);
      const mint = p.relationships.base_token.data.id;
      const reason = mints.has(mint)
        ? "DUPLICATE_MINT"
        : mints.size >= max
          ? "MONITOR_LIMIT"
          : null;
      await rows("insert into cohort_members values($1,$2,$3,$4,$5)", [
        cohort.id,
        p.attributes.address,
        ++rank,
        !reason,
        reason,
      ]);
      if (!reason) {
        mints.add(mint);
        await rows("update pools set active=true where address=$1", [
          p.attributes.address,
        ]);
        await scheduleLiquidity(p.attributes.address, at);
      }
    }
    return { discovered: all.size, selected: mints.size, cohort: cohort.id };
  });
}
export async function snapshot() {
  const pools = await rows(
    "select address from pools where active order by address",
  );
  for (let i = 0; i < pools.length; i += 30) {
    const packet = await cg.multi(pools.slice(i, i + 30).map((p) => p.address));
    await transaction(async () => {
      for (const p of packet.value.data)
        await savePool(p, packet.source, packet.at);
    });
  }
  return { requested: pools.length };
}
export async function scheduleLiquidity(pool: string, at: string) {
  const hi = sec(at);
  const past = await first(
    "select max(hi) as hi from coverage_windows where scope=$1 and kind='liquidity' and status='complete'",
    [pool],
  );
  const lo = past?.hi
    ? Math.max(
        hi - limit("MONITOR_HISTORY_DAYS", 7, 1, 90) * day,
        sec(past.hi) - 600,
      )
    : hi - limit("MONITOR_HISTORY_DAYS", 7, 1, 90) * day;
  return enqueue(
    "liquidity",
    "liquidity:" +
      pool +
      ":" +
      Math.floor(hi / (60 * limit("LIQUIDITY_POLL_INTERVAL_MIN", 15, 5, 1440))),
    { pool, lo: String(lo), hi: String(hi) },
    3,
  );
}
export async function pollLiquidity(args: Record<string, string>) {
  const { pool } = args;
  const lo = Number(args.lo),
    hi = Number(args.hi);
  let cursor = args.cursor;
  let seen: string[] = JSON.parse(args.seen || "[]");
  let page = Number(args.page || 0);
  let last = Number(args.last || Infinity),
    ordered = args.ordered !== "false",
    count = 0;
  const sources: string[] = JSON.parse(args.sources || "[]");
  for (let slice = 0; slice < 3; slice++) {
    let packet;
    try {
      packet = await cg.liquidity(pool, cursor);
    } catch (e) {
      if (
        cursor &&
        e instanceof ProviderError &&
        e.code === "CG_HTTP_400" &&
        !args.restarted
      ) {
        return pollLiquidity({
          pool,
          lo: args.lo,
          hi: args.hi,
          restarted: "1",
        });
      }
      throw e;
    }
    page++;
    sources.push(packet.source);
    const items = packet.value.data;
    await transaction(async () => {
      for (const { id, attributes: a } of items) {
        const t = sec(a.block_timestamp);
        if (t > last) ordered = false;
        last = t;
        if (t < lo || t > hi) continue;
        count++;
        await rows(
          "insert into liquidity_events(pool,provider_id,signature,actor,t,block_number,kind,usd,base_mint,quote_mint,base_amount,quote_amount,base_price,quote_price,source_id) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) on conflict do nothing",
          [
            pool,
            id,
            a.tx_hash,
            a.tx_from_address,
            a.block_timestamp,
            a.block_number,
            a.kind,
            a.volume_in_usd,
            a.base_token_address,
            a.quote_token_address,
            a.base_token_amount,
            a.quote_token_amount,
            a.base_token_price_in_usd,
            a.quote_token_price_in_usd,
            packet.source,
          ],
        );
        if (a.kind === "remove" && a.volume_in_usd !== null) {
          const event = await first(
            "with baseline as (select (select reserve from pool_snapshots where pool=$1 and captured_at<$3 and captured_at>=$3::timestamptz-interval '10 minutes' order by captured_at desc limit 1) as r) insert into investigations(event_key,pool,provider_id,t0,severity) select $5,$1,$2,$3,case when $4::numeric>=25000 or $4::numeric/nullif(r,0) between .5 and 1 then 'large' else 'moderate' end from baseline where $4::numeric>=5000 or ($4::numeric>=500 and $4::numeric/nullif(r,0) between .2 and 1) on conflict(event_key) do nothing returning id",
            [
              pool,
              id,
              a.block_timestamp,
              a.volume_in_usd,
              hash(["solana", pool, id, "1.0.0"]),
            ],
          );
          if (event)
            await enqueue("enrich", "enrich:" + event.id, { id: event.id }, 5);
        }
      }
    });
    const next = packet.value.meta.next_cursor;
    if (!next || (ordered && last < lo)) {
      await coverage(pool, "liquidity", lo, hi, "complete", null, sources);
      return { count, page };
    }
    if (seen.includes(next) || page >= 20) {
      await coverage(
        pool,
        "liquidity",
        lo,
        hi,
        "partial",
        page >= 20 ? "PAGE_CAP" : "REPEATED_CURSOR",
        sources,
      );
      return { count, page };
    }
    seen = [...seen, next];
    cursor = next;
  }
  await coverage(
    pool,
    "liquidity",
    lo,
    hi,
    "partial",
    "CONTINUATION_QUEUED",
    sources,
  );
  await enqueue(
    "liquidity",
    "continue:" + hash([pool, lo, hi, cursor]),
    {
      ...args,
      cursor: cursor!,
      page: String(page),
      last: String(last),
      ordered: String(ordered),
      sources: JSON.stringify(sources),
      seen: JSON.stringify(seen),
    },
    4,
  );
  return { count, page };
}
export async function storeCandles(
  pool: string,
  mint: string,
  lo: number,
  hi: number,
) {
  if (
    await first(
      "select 1 from coverage_windows where scope=$1 and kind='candles' and lo<=$2 and hi>=$3 ",
      [pool, iso(lo), iso(hi)],
    )
  )
    return;
  const packet = await cg.candles(
    pool,
    mint,
    hi + 1,
    Math.ceil((hi - lo) / 300) + 4,
  );
  const items = packet.value.data.attributes.ohlcv_list
    .filter((v) => v[0] + 300 <= hi && v[0] >= lo - 300)
    .map(([t, o, h, l, c, v]) => ({ start_at: iso(t), o, h, l, c, v }));
  await rows(
    "insert into candles(pool,mint,start_at,o,h,l,c,v,source_id) select $1,$2,x.*,$3 from jsonb_to_recordset($4) as x(start_at timestamptz,o numeric,h numeric,l numeric,c numeric,v numeric) on conflict do nothing",
    [pool, mint, packet.source, JSON.stringify(items)],
  );
  const times = new Set(items.map((v) => sec(v.start_at)));
  let gaps = 0;
  for (let t = Math.ceil(lo / 300) * 300; t + 300 <= hi; t += 300)
    if (!times.has(t)) gaps++;
  await coverage(
    pool,
    "candles",
    lo,
    hi,
    gaps ? "partial" : "complete",
    gaps ? "MISSING_BUCKETS" : null,
    [packet.source],
  );
}
export async function storeBenchmark(lo: number, hi: number) {
  if (
    await first(
      "select 1 from coverage_windows where scope='solana' and kind='benchmark' and lo<=$1 and hi>=$2 and status='complete'",
      [iso(lo), iso(hi)],
    )
  )
    return;
  const packet = await cg.benchmark(lo, hi);
  const values = packet.value.prices
    .filter(([t, p]) => t <= hi * 1000 && Number(p) > 0)
    .map(([t, price]) => ({ t: new Date(t).toISOString(), price }));
  await rows(
    "insert into benchmark_points(t,price,source_id) select x.*,$1 from jsonb_to_recordset($2) as x(t timestamptz,price numeric) on conflict do nothing",
    [packet.source, JSON.stringify(values)],
  );
  const times = values.map((x) => Date.parse(x.t) / 1000).sort((a, b) => a - b);
  const dense =
    times.length > 1 &&
    times[0] - lo <= 600 &&
    hi - times[times.length - 1] <= 600 &&
    times.every((t, i) => !i || t - times[i - 1] <= 600);
  await coverage(
    "solana",
    "benchmark",
    lo,
    hi,
    dense ? "complete" : "partial",
    dense ? null : "GRANULARITY_OR_GAPS",
    [packet.source],
  );
}
export async function storeTrades(pool: string, lo: number, hi: number) {
  let cursor: string | undefined;
  const seen = new Set<string>(),
    sources: string[] = [];
  for (let page = 0; page < 4; page++) {
    const packet = await cg.trades(pool, lo, hi, cursor);
    sources.push(packet.source);
    const items = packet.value.data.map(({ id, attributes: a }) => ({
      provider_id: id,
      signature: a.tx_hash,
      actor: a.tx_from_address,
      t: a.block_timestamp,
      from_mint: a.from_token_address,
      to_mint: a.to_token_address,
      from_amount: a.from_token_amount,
      to_amount: a.to_token_amount,
      usd: a.volume_in_usd,
      anomalous: a.is_anomalous,
    }));
    await rows(
      "insert into trades(pool,provider_id,signature,actor,t,from_mint,to_mint,from_amount,to_amount,usd,anomalous,source_id) select $1,x.*,$2 from jsonb_to_recordset($3) as x(provider_id text,signature text,actor text,t timestamptz,from_mint text,to_mint text,from_amount numeric,to_amount numeric,usd numeric,anomalous boolean) on conflict do nothing",
      [pool, packet.source, JSON.stringify(items)],
    );
    const next = packet.value.meta.next_cursor;
    if (!next) {
      await coverage(pool, "trades", lo, hi, "complete", null, sources);
      return;
    }
    if (seen.has(next)) break;
    seen.add(next);
    cursor = next;
  }
  await coverage(
    pool,
    "trades",
    lo,
    hi,
    "partial",
    "PAGINATION_INCOMPLETE",
    sources,
  );
}
