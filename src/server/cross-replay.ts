import { rows } from "./db";
import { refreshRelatedMarkets } from "./market-history";
import { sec } from "./ingestion";
import { enqueue } from "./queue";
export async function scheduleRelatedHistory(
  pool: string,
  mint: string,
  windows: { t0: number; hi: number }[],
  cachedOnly = false,
) {
  if (!cachedOnly) await refreshRelatedMarkets(mint);
  const peers = await rows<{ address: string; lo: number; hi: number }>(
    `select p.address,min(w.t0-4200)::int lo,max(w.hi)::int hi
   from jsonb_to_recordset($3) w(t0 integer,hi integer) cross join lateral(
     select address from market_latest where (mint=$1 or quote=$1) and address<>$2
      and (created_at is null or created_at<=to_timestamp(w.t0))
     order by active desc,reserve desc nulls last,address limit 4
   )p group by p.address`,
    [mint, pool, JSON.stringify(windows)],
  );
  for (const p of peers)
    await enqueue(
      "peer_history",
      "sibling:" + p.address + ":" + mint + ":" + p.lo + ":" + p.hi,
      { pool: p.address, mint, lo: String(p.lo), hi: String(p.hi) },
      7,
    );
}
export async function crossReplay(
  pool: string,
  mint: string,
  t0: string,
  lo: string,
  hi: string,
) {
  const pools = await rows<{
    address: string;
    name: string;
    dex: string;
    active: boolean;
  }>(
    `select p.address,p.name,p.dex,p.active from pools p where p.address=$1 or ((p.mint=$2 or p.quote=$2) and (p.created_at is null or p.created_at<=$3) and (p.active or exists(select 1 from candles c where c.pool=p.address and c.seconds=300 and c.mint=$2 and c.start_at between $4 and $3))) order by (p.address=$1) desc,p.active desc,p.dex,p.address limit 70`,
    [pool, mint, hi, lo],
  );
  const addresses = pools.map((p) => p.address);
  const [bars, reserves, markers, sol] = await Promise.all([
    rows<{ pool: string; t: number; value: string; source: string }>(
      `select pool,extract(epoch from start_at)::int+seconds t,c value,source_id source from candles where pool=any($1) and mint=$2 and seconds=300 and start_at>=$3 and start_at+seconds*interval '1 second'<=$4 order by start_at,pool`,
      [addresses, mint, lo, hi],
    ),
    rows<{ pool: string; t: number; value: string }>(
      `select pool,extract(epoch from captured_at)::int t,reserve value from pool_snapshots where pool=any($1) and captured_at between $2 and $3 and reserve is not null order by captured_at,pool`,
      [addresses, lo, hi],
    ),
    rows<{
      pool: string;
      t: string;
      kind: string;
      signature: string;
      usd: string | null;
    }>(
      `select * from ((select pool,t,kind,signature,usd from liquidity_events where pool=any($1) and t between $2 and $3 order by t desc limit 100) union all (select pool,t,'trade' kind,signature,usd from trades where pool=any($1) and t between $2 and $3 and usd is not null order by usd desc limit 30)) x order by t,pool`,
      [addresses, lo, hi],
    ),
    rows<{ t: number; value: string; source: string }>(
      "select extract(epoch from t)::int t,price value,source_id source from benchmark_points where t between $1 and $2 order by t",
      [lo, hi],
    ),
  ]);
  return {
    pools,
    bars,
    reserves,
    markers,
    sol,
    t0: sec(t0),
    lo: sec(lo),
    hi: sec(hi),
  };
}
export type CrossReplay = Awaited<ReturnType<typeof crossReplay>>;
