import { cg, ProviderError } from "./provider";
import { first, rows, transaction, take } from "./db";
import { iso } from "./ingestion";
type Price = { t: string; value: string; source_id: string };
export async function collectPoolHistory(
  pool: string,
  mint: string,
  onDemand = false,
) {
  if (!process.env.COINGECKO_API_KEY) return;
  const claimed = await transaction(async () => {
    const r = await first(
      `insert into pool_history_checks(pool,next_attempt) values($1,now()+interval '90 seconds')
   on conflict(pool) do update set checked_at=now(),state='collecting',next_attempt=now()+interval '90 seconds',reason=null
   where pool_history_checks.next_attempt<=now() returning checked_at::text as lease`,
      [pool],
    );
    if (r && onDemand) await take("on-demand-history", "quarterHour", 35);
    return r?.lease;
  });
  if (!claimed) return;
  try {
    const hi = Math.floor(Date.now() / 1000 / 3600) * 3600;
    const packet = await cg.hourly(pool, mint, hi);
    const bars = packet.value.data.attributes.ohlcv_list
      .filter((b) => b[0] + 3600 <= hi && b[0] >= hi - 604800)
      .map(([t, o, h, l, c, v]) => ({ start_at: iso(t), o, h, l, c, v }));
    await transaction(async () => {
      await rows(
        `insert into candles(pool,mint,seconds,start_at,o,h,l,c,v,source_id) select $1,$2,3600,x.*,$3 from jsonb_to_recordset($4) as x(start_at timestamptz,o numeric,h numeric,l numeric,c numeric,v numeric) on conflict do nothing`,
        [pool, mint, packet.source, JSON.stringify(bars)],
      );
      await rows(
        "update pool_history_checks set state=$3,next_attempt=now()+interval '12 hours',source=$4,reason=null where pool=$1 and checked_at=$2",
        [
          pool,
          claimed,
          bars.length ? "available" : "no_observations",
          packet.source,
        ],
      );
    });
  } catch (e) {
    await rows(
      "update pool_history_checks set state='degraded',next_attempt=now()+interval '20 minutes',reason=$3 where pool=$1 and checked_at=$2",
      [pool, claimed, e instanceof ProviderError ? e.code : "HISTORY_RETRY"],
    );
    throw e;
  }
}
export async function poolPriceHistory(pool: string, mint: string) {
  const points = (seconds: number) =>
    rows<Price>(
      "select start_at+seconds*interval '1 second' t,c value,source_id from candles where pool=$1 and mint=$2 and seconds=$3 and start_at>=now()-interval '7 days' and start_at+seconds*interval '1 second'<=now() order by start_at",
      [pool, mint, seconds],
    );
  let hourly = await points(3600);
  if (!hourly.length) {
    try {
      await collectPoolHistory(pool, mint, true);
    } catch {
      /* Keep previous priced observations usable during a provider interruption. */
    }
    hourly = await points(3600);
  }
  if (hourly.length)
    return {
      points: hourly,
      interval: 3600,
      label: "Hourly USD close",
      source: "closed hourly candles",
      state: "available",
    };
  const fine = await points(300);
  if (fine.length)
    return {
      points: fine,
      interval: 300,
      label: "Five-minute USD close",
      source: "closed five-minute candles",
      state: "available",
    };
  const snapshots = await rows<Price>(
    "select captured_at t,price value,source_id from pool_snapshots where pool=$1 and captured_at>=now()-interval '7 days' and price is not null order by captured_at",
    [pool],
  );
  const check = await first(
    "select state from pool_history_checks where pool=$1",
    [pool],
  );
  return {
    points: snapshots,
    interval: 0,
    label: "Captured USD price",
    source: "captured pool quotes",
    state: check?.state || "awaiting",
  };
}
export function nextHistoryBatch(size: number) {
  return rows<{ address: string; mint: string }>(
    `select p.address,p.mint from pools p left join pool_history_checks c on c.pool=p.address where c.pool is null or c.next_attempt<=now() order by p.active desc,(c.pool is null) desc,p.discovered_at desc,p.address limit $1`,
    [size],
  );
}
