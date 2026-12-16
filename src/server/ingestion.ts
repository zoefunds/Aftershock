import { z } from "zod";
import { poolSchema } from "../domain/schemas";
import { cg, ProviderError } from "./provider";
import { rows, first, transaction, hash, limit } from "./db";
import {
  directory,
  documentsEvents,
  liquidityRequestFailure,
} from "./protocols";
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
type PoolRecord = { p: z.infer<typeof poolSchema>; source: string; at: string };
export function monitorOrder(
  groups: { address: string; dex: string }[][],
  directEvents: Set<string>,
  max: number,
) {
  const ordered: string[] = [];
  const seen = new Set<string>();
  const add = (address: string) => {
    if (!seen.has(address)) {
      seen.add(address);
      ordered.push(address);
    }
  };
  for (const group of groups) if (group[0]) add(group[0].address);
  const directGroups = groups.filter(
    (group) => group.length > 0 && directEvents.has(group[0].dex),
  );
  const quota = Math.min(
    8,
    1 +
      Math.floor(
        Math.max(0, max - groups.length) / Math.max(1, directGroups.length),
      ),
  );
  for (const group of directGroups)
    for (const record of group.slice(0, quota)) add(record.address);
  for (let i = 0; i < Math.max(0, ...groups.map((group) => group.length)); i++)
    for (const group of groups) if (group[i]) add(group[i].address);
  return ordered;
}
export async function saveMarkets(records: PoolRecord[]) {
  if (!records.length) return;
  const input = JSON.stringify(
    records.map(({ p, source, at }) => {
      const a = p.attributes,
        r = p.relationships;
      return {
        pool: a.address,
        dex: r.dex.data.id,
        mint: r.base_token.data.id,
        quote: r.quote_token.data.id,
        name: a.name,
        created: a.pool_created_at,
        source,
        at,
        reserve: a.reserve_in_usd,
        price: a.base_token_price_usd,
        volume: a.volume_usd.h24,
        transactions: a.transactions?.h24,
        cap: a.market_cap_usd,
        fdv: a.fdv_usd,
        change: a.price_change_percentage?.h24,
      };
    }),
  );
  await transaction(async () => {
    await rows(
      `insert into tokens(mint,symbol)
      select distinct on(mint) mint,symbol from (select x->>'mint' mint,split_part(x->>'name',' / ',1) symbol from jsonb_array_elements($1::jsonb) x union all select x->>'quote',split_part(x->>'name',' / ',2) from jsonb_array_elements($1::jsonb) x) t order by mint,symbol on conflict do nothing`,
      [input],
    );
    await rows(
      `insert into pools(address,dex,mint,quote,name,created_at,source_id)
      select distinct on(x->>'pool') x->>'pool',x->>'dex',x->>'mint',x->>'quote',x->>'name',(x->>'created')::timestamptz,(x->>'source')::uuid from jsonb_array_elements($1::jsonb) with ordinality as batch(x,ord) order by x->>'pool',ord
      on conflict(address) do update set name=excluded.name,source_id=excluded.source_id,created_at=coalesce(pools.created_at,excluded.created_at)
      where pools.mint=excluded.mint and pools.quote=excluded.quote and pools.dex=excluded.dex
        and (pools.created_at is null or excluded.created_at is null or pools.created_at=excluded.created_at)`,
      [input],
    );
    await rows(
      `insert into pool_identity_conflicts(pool,source,registered,incoming,observed_at)
       select p.address,(x->>'source')::uuid,jsonb_build_object('mint',p.mint,'quote',p.quote,'dex',p.dex,'created',p.created_at),x,(x->>'at')::timestamptz
       from jsonb_array_elements($1::jsonb) x join pools p on p.address=x->>'pool'
       where p.mint<>x->>'mint' or p.quote<>x->>'quote' or p.dex<>x->>'dex'
          or p.created_at<>(x->>'created')::timestamptz on conflict do nothing`,
      [input],
    );
    await rows(
      `insert into pool_snapshots(pool,bucket,captured_at,reserve,price,volume,transactions,source_id,market_cap,fdv,change_h24)
      select x->>'pool',date_bin(interval '5 minutes',(x->>'at')::timestamptz,'2000-01-01'),(x->>'at')::timestamptz,(x->>'reserve')::numeric,nullif((x->>'price')::numeric,0),(x->>'volume')::numeric,x->'transactions',(x->>'source')::uuid,(x->>'cap')::numeric,(x->>'fdv')::numeric,(x->>'change')::numeric from jsonb_array_elements($1::jsonb) x where not exists(select 1 from pool_identity_conflicts c where c.pool=x->>'pool' and c.source=(x->>'source')::uuid) on conflict do nothing`,
      [input],
    );
  });
}
export async function discover(bucket: string) {
  const existing = await first(
    "select id from monitor_cohorts where as_of=$1",
    [bucket],
  );
  if (existing) return { cohort: existing.id };
  const protocols = await directory();
  // Core market families every cycle. Other directory entries rotate in bounded groups.
  const core = protocols.filter((d) =>
    /^(pumpswap|raydium(?:-clmm|-cpmm)?|orca|meteora(?:-damm-v[12]|-dlmm(?:-pro)?)?)$/.test(
      d.id,
    ),
  );
  const extra = protocols
    .filter((d) => !core.includes(d))
    .sort((a, b) => a.id.localeCompare(b.id));
  const offset = extra.length
    ? (Math.floor(sec(bucket) / 3600) * 6) % extra.length
    : 0;
  const sample = [
    ...core,
    ...[...extra.slice(offset), ...extra.slice(0, offset)].slice(0, 6),
  ];
  const groups: PoolRecord[][] = [];
  const failures: string[] = [];
  for (const adapter of sample) {
    try {
      const packet = await adapter.discover();
      const records = packet.value.data
        .filter((p) => p.relationships.dex.data.id === adapter.id)
        .map((p) => ({ p, source: packet.source, at: packet.at }));
      groups.push(records);
      await rows(
        "update protocols set discovery_state=$2,last_checked=now(),last_error=null where id=$1",
        [adapter.id, records.length ? "Available" : "Currently unavailable"],
      );
      if (documentsEvents(adapter.name) && records.length) {
        try {
          const probe = await adapter.events(records[0].p.attributes.address);
          await rows(
            "update protocols set direct_events=true,event_source=$2 where id=$1",
            [adapter.id, probe.source],
          );
        } catch (e) {
          await rows("update protocols set last_error=$2 where id=$1", [
            adapter.id,
            e instanceof ProviderError ? e.code : "EVENT_PROBE_FAILED",
          ]);
        }
      }
    } catch (e) {
      failures.push(adapter.id);
      await rows(
        "update protocols set discovery_state='Temporarily degraded',last_checked=now(),last_error=$2 where id=$1",
        [adapter.id, e instanceof ProviderError ? e.code : "DISCOVERY_FAILED"],
      );
    }
  }
  const max = limit("MONITOR_POOL_LIMIT", 40, 1, 250),
    verified = new Set(
      (
        await rows<{ id: string }>(
          "select id from protocols where direct_events",
        )
      ).map((row) => row.id),
    ),
    addresses = monitorOrder(
      groups.map((group) =>
        group.map((record) => ({
          address: record.p.attributes.address,
          dex: record.p.relationships.dex.data.id,
        })),
      ),
      verified,
      max,
    );
  if (!addresses.length) throw new ProviderError("DISCOVERY_EMPTY", true);
  return transaction(async () => {
    const cohort = await first(
      "insert into monitor_cohorts(as_of,criteria) values($1,$2) on conflict(as_of) do nothing returning id",
      [
        bucket,
        {
          network: "solana",
          dexes: sample.map((p) => p.id),
          failed: failures,
          sort: "one pool per discovered DEX, then up to eight per verified direct-event DEX, then round robin by provider 24h volume",
          directEventQuota: 8,
          pageCap: 1,
          limit: max,
          prospective: false,
        },
      ],
    );
    if (!cohort) return {};
    await saveMarkets(groups.flat());
    await rows(
      "insert into cohort_members(cohort,pool,rank,selected,reason) select $1,p,i,i<=$3,case when i>$3 then 'MONITOR_LIMIT' end from unnest($2::text[]) with ordinality a(p,i)",
      [cohort.id, addresses, max],
    );
    await rows(
      "update pools set active=(address=any($1)) where active or address=any($1)",
      [addresses.slice(0, max)],
    );
    const deep = await rows(
      "select p.address from pools p join protocols d on d.id=p.dex where p.active and d.direct_events order by p.address",
    );
    for (const p of deep) await scheduleLiquidity(p.address, bucket);
    return {
      cohort: cohort.id,
      discovered: addresses.length,
      selected: Math.min(max, addresses.length),
      protocols: groups.filter((g) => g.length).length,
      failures,
    };
  });
}
export async function snapshot() {
  const pools = await rows(
    "select address from pools where active order by address",
  );
  for (let i = 0; i < pools.length; i += 30) {
    const packet = await cg.multi(pools.slice(i, i + 30).map((p) => p.address));
    await saveMarkets(
      packet.value.data.map((p) => ({
        p,
        source: packet.source,
        at: packet.at,
      })),
    );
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
  // A delayed discovery job can run after a newer poll has already completed.
  // Its historical cutoff must never create a reversed coverage window.
  if (lo > hi) return null;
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
  // Older queued jobs may already contain a reversed window. Finish those
  // without a provider request or a false coverage record.
  if (lo > hi) return { count: 0, page: 0, skipped: "obsolete_window" };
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
      if (e instanceof ProviderError && e.code === "CG_HTTP_400") {
        const protocol = await first(
          "select d.name from pools p join protocols d on d.id=p.dex where p.address=$1",
          [pool],
        );
        throw new ProviderError(
          liquidityRequestFailure(protocol?.name, !!cursor),
        );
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
  const asset = await first("select mint from pools where address=$1", [pool]);
  const kind = asset?.mint === mint ? "candles" : "candles:" + mint;
  if (
    await first(
      "select 1 from coverage_windows w where scope=$1 and kind=$4 and lo<=$2 and hi>=$3 and (status='complete' or (status='partial' and exists(select 1 from source_records s where s.id=w.source_ids[1] and s.fetched_at>now()-interval '24 hours'))) limit 1",
      [pool, iso(lo), iso(hi), kind],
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
    kind,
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
  if (
    await first(
      "select 1 from coverage_windows where scope=$1 and kind='trades' and status='complete' and lo<=$2 and hi>=$3 limit 1",
      [pool, iso(lo), iso(hi)],
    )
  )
    return;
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
