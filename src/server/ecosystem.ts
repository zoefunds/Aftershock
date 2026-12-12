import { rows, first } from "./db";
import { address } from "../domain/schemas";
import { documentsEvents } from "./protocols";
import { programs } from "./programs";

export const venues = () =>
  rows<{ id: string; name: string }>(
    "select id,name from protocols order by name,id",
  );
export function ecosystemSummary(dex = "") {
  return first(
    `select count(*)::int pools,count(distinct dex)::int protocols,(select count(distinct mint)::int from (select mint from market_latest where active and ($1='' or dex=$1) union select quote from market_latest where active and ($1='' or dex=$1)) t) tokens,sum(reserve) reserve,sum(volume) volume,count(reserve)::int priced,max(captured_at) as_of from market_latest where active and ($1='' or dex=$1)`,
    [dex],
  );
}
export function protocolTable() {
  return rows(`select d.*,coalesce(m.n,0) n,coalesce(m.active,0) active,m.reserve,m.volume,m.priced,m.as_of,m.buys,m.sells
    from protocols d left join lateral(select count(*)::int n,count(*) filter(where active)::int active,sum(reserve) filter(where active) reserve,count(reserve) filter(where active)::int priced,sum(volume) filter(where active) volume,sum((transactions->>'buys')::bigint) filter(where active) buys,sum((transactions->>'sells')::bigint) filter(where active) sells,max(captured_at) as_of from market_latest where dex=d.id)m on true order by m.reserve desc nulls last,d.name`);
}
export async function marketList(q: Record<string, string> = {}) {
  const numeric = (key: string) =>
    /^\d{1,16}(\.\d{1,8})?$/.test(q[key] || "") ? q[key] : null;
  return rows(
    `select m.*,r.program,d.name venue from market_latest m left join protocols d on d.id=m.dex left join pool_programs r on r.pool=m.address
    where ($1='' or m.dex=$1) and ($2='' or m.mint=$2 or m.quote=$2 or m.address=$2 or strpos(lower(m.name),lower($2))>0)
    and ($3::numeric is null or reserve>=$3) and ($4::numeric is null or market_cap>=$4) and ($5::numeric is null or m.created_at>=now()-$5*interval '1 day')
    and ($6=false or m.active) and ($7=false or abs(change_h24)>=20)
    order by m.active desc,m.reserve desc nulls last,m.address limit 100`,
    [
      (q.dex || "").slice(0, 100),
      (q.q || "").slice(0, 100),
      numeric("reserve"),
      numeric("cap"),
      numeric("days"),
      q.active === "yes",
      q.anomaly === "yes",
    ],
  );
}
export async function tokenMarkets(mint: string) {
  address.parse(mint);
  const [token, pools, history, events, holder] = await Promise.all([
    first("select * from tokens where mint=$1", [mint]),
    rows(
      "select m.*,r.program from market_latest m left join pool_programs r on r.pool=m.address where m.mint=$1 or m.quote=$1 order by reserve desc nulls last,address limit 250",
      [mint],
    ),
    rows(
      `select p.address,p.name,p.dex,p.created_at t,'Pool created' kind from pools p where (p.mint=$1 or p.quote=$1) and created_at is not null order by created_at,address limit 150`,
      [mint],
    ),
    rows(
      `select i.id,p.name,p.dex,i.t0 t,l.kind,l.usd,l.signature from investigations i join pools p on p.address=i.pool join liquidity_events l using(pool,provider_id) where p.mint=$1 or p.quote=$1 order by i.t0 desc limit 30`,
      [mint],
    ),
    first(
      "select observed_at,holders,source from holder_observations where mint=$1 order by observed_at desc limit 1",
      [mint],
    ),
  ]);
  return { token, pools, history, events, holder };
}
export function flowLedger(dex = "", hours = 24) {
  return rows(
    `select p.dex,p.name,p.mint,e.pool,e.provider_id,e.t,e.kind,e.usd,e.signature,e.actor,r.status from liquidity_events e join pools p on p.address=e.pool left join rpc_transactions r on r.signature=e.signature where e.t>=now()-$2*interval '1 hour' and ($1='' or p.dex=$1) order by e.t desc,e.provider_id limit 75`,
    [dex, hours],
  );
}
export function historicalReserves(dex = "") {
  // Pair snapshots for the same active pool before comparing USD reserve.
  return rows(
    `select m.dex,count(*)::int pairs,sum(past.reserve) before,sum(m.reserve) current,sum(m.reserve-past.reserve) delta,min(past.captured_at) earliest,max(m.captured_at) latest from market_latest m join lateral(select s.reserve,s.captured_at from pool_snapshots s where s.pool=m.address and s.captured_at<=m.captured_at-interval '1 hour' and s.captured_at>=m.captured_at-interval '90 minutes' and s.reserve is not null order by s.captured_at desc limit 1) past on true where m.active and m.reserve is not null and ($1='' or m.dex=$1) group by m.dex order by abs(sum(m.reserve-past.reserve)) desc`,
    [dex],
  );
}
export async function poolCapabilities(pool: string) {
  const r = await first(
    `select m.*,d.name venue,d.discovery_state,d.direct_events,r.program,r.slot,
    exists(select 1 from candles where pool=m.address) bars,
    (select status from coverage_windows where scope=m.address and kind='trades' order by hi desc limit 1) trades,
    (select status from coverage_windows where scope=m.address and kind='liquidity' order by hi desc limit 1) liquidity,
    exists(select 1 from liquidity_events l join rpc_transactions x on x.signature=l.signature where l.pool=m.address and x.status='found_success' and m.address=any(x.accounts)) rpc,
    exists(select 1 from holder_observations where mint=m.mint and holders is not null) holders,
    exists(select 1 from pool_snapshots s where s.pool=m.address and s.captured_at<m.captured_at) history,
    exists(select 1 from investigations i join investigation_metrics im on im.investigation=i.id where i.pool=m.address and im.metrics->'peer'->>'value' is not null) study
    from market_latest m left join protocols d on d.id=m.dex left join pool_programs r on r.pool=m.address where m.address=$1`,
    [pool],
  );
  if (!r) return null;
  const observed = (yes: boolean) => (yes ? "Available" : "Awaiting ingestion");
  const covered = (state: string) =>
    state === "complete"
      ? "Available"
      : state === "partial"
        ? "Partial coverage"
        : state === "unavailable"
          ? "Currently unavailable"
          : "Awaiting ingestion";
  return {
    program: r.program,
    implementation: programs[r.program],
    slot: r.slot,
    capabilities: [
      [
        "Market snapshots",
        !r.captured_at
          ? "Awaiting ingestion"
          : Date.now() - Date.parse(r.captured_at) > 3600000
            ? "Partial coverage"
            : "Available",
      ],
      ["Historical price", observed(r.bars)],
      ["Historical trades", covered(r.trades)],
      ["Liquidity snapshots", observed(r.reserve != null)],
      [
        "Direct liquidity events",
        r.liquidity
          ? covered(r.liquidity)
          : documentsEvents(r.venue || "")
            ? "Awaiting ingestion"
            : "Unsupported",
      ],
      ["RPC pool association", observed(r.rpc)],
      ["Holder count", observed(r.holders)],
      ["Reserve history", observed(r.history)],
      ["Migration evidence", r.rpc ? "Partial coverage" : "Awaiting ingestion"],
      ["Matched event studies", observed(r.study)],
    ],
  };
}

export async function migrations(dex = "", hours = 168) {
  const matches = await rows<{
    origin: string;
    odex: string;
    destination: string;
    ddex: string;
    mint: string;
    seconds: number;
    same_actor: boolean;
    ws: string;
    ds: string;
    out_amount: string;
    in_amount: string;
  }>(
    `select a.pool outgoing,b.pool incoming,a.t withdrawal,b.t deposit,a.signature ws,b.signature ds,a.base_mint mint,a.base_amount out_amount,b.base_amount in_amount,(a.actor=b.actor) same_actor,p.name origin,p.dex odex,q.name destination,q.dex ddex,extract(epoch from b.t-a.t)::int seconds
  from liquidity_events a join liquidity_events b on a.base_mint=b.base_mint and a.pool<>b.pool and b.t between a.t and a.t+interval '30 minutes' and b.kind='add'
  join pools p on p.address=a.pool join pools q on q.address=b.pool where a.kind='remove' and a.t>=now()-$2*interval '1 hour' and ($1='' or p.dex=$1 or q.dex=$1) and a.base_amount>0 and b.base_amount between a.base_amount*0.8 and a.base_amount/0.8
  order by a.t desc,a.provider_id,b.provider_id limit 50`,
    [dex, hours],
  );
  return matches.map((x) => ({
    ...x,
    classification: classifyMigration({
      sameMint: true,
      seconds: x.seconds,
      sameAuthority: x.same_actor === true,
      outAmount: x.out_amount,
      inAmount: x.in_amount,
    }),
  }));
}
import { classifyMigration } from "../domain/migration";
