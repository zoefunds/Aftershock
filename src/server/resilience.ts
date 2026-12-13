import { rows } from "./db";
import type { ResilienceEvent } from "../domain/resilience";

export function resilienceInputs(asOf: string) {
  return rows<ResilienceEvent>(
    `with candidates as (
    select i.id,i.pool,p.mint,p.quote,p.dex,p.name,p.created_at created,i.t0,l.source_id source,l.signature,l.usd withdrawal,
      row_number() over(partition by p.mint order by i.t0,i.id) rank,count(*) over(partition by p.mint)::int multiplicity
    from investigations i join pools p on p.address=i.pool join protocols d on d.id=p.dex and d.direct_events
    join liquidity_events l using(pool,provider_id) where i.t0 between $1::timestamptz-interval '7 days' and $1::timestamptz-interval '30 minutes' and l.kind='remove' and l.base_mint=p.mint and l.quote_mint=p.quote
  ) select c.id,c.pool,c.mint,c.quote,c.dex,c.name,c.created,c.t0,c.source,c.signature,c.withdrawal,c.multiplicity "eventCount",
    pre.reserve,pre.market_cap cap,pre.source_id "snapshotSource",post.reserve "subsequentReserve",post.source_id "subsequentSource",
    case when m->'solAdjusted'->>'status'='complete' then m->'solAdjusted'->>'value' end sol,
    case when m->'peer'->>'status'='complete' then m->'peer'->>'value' end peer,
    case when m->'lwi'->>'status'='complete' then m->'lwi'->>'value' end lwi,
    case when m->'lrr'->>'status'='complete' then m->'lrr'->>'value' end lrr,
    case when m->'trading'->>'interpretable'='true' then m->'trading'->'hhi'->>'value' end hhi,
    case when m->'coverage'->'checks'->>'trades'='pass' then (m->'trading'->>'count')::int end trades,
    array_remove(array[m->'inputs'->'benchmarkPre'->>'source',m->'inputs'->'benchmarkPost'->>'source'],null) "benchmarkSources",
    coalesce(bars.closes,'[]'::jsonb) closes from candidates c
    left join lateral(select metrics m from investigation_metrics where investigation=c.id and horizon=1800 and (metrics->>'asOf')::timestamptz>=c.t0+interval '30 minutes') metrics on true
    left join lateral(select reserve,market_cap,source_id from base_market_snapshots where pool=c.pool and captured_at<c.t0 and captured_at>=c.t0-interval '10 minutes' order by captured_at desc limit 1) pre on true
    left join lateral(select reserve,source_id from pool_snapshots where pool=c.pool and captured_at between c.t0+interval '25 minutes' and c.t0+interval '30 minutes' order by captured_at desc limit 1) post on true
    left join lateral(select jsonb_agg(jsonb_build_object('end',extract(epoch from start_at)::bigint+300,'close',b.c::text,'source',source_id) order by start_at) closes from candles b where b.pool=c.pool and b.mint=c.mint and b.seconds=300 and b.v>0 and b.start_at>=date_bin(interval '5 minutes',c.t0,'2000-01-01')-interval '1 hour' and b.start_at+interval '5 minutes'<=c.t0+interval '30 minutes') bars on true
    where rank=1 order by c.t0,c.id limit 501`,
    [asOf],
  );
}
