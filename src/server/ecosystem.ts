import { rows, first } from "./db";
import { address } from "../domain/schemas";
import type { PricePool } from "../domain/token-price-dispersion";
import { documentsEvents } from "./protocols";
import { programs } from "./programs";

export const venues = () =>
  rows<{ id: string; name: string; direct_events: boolean }>(
    "select id,name,direct_events from protocols order by name,id",
  );
export async function tokenDirectory(q = "", requestedPage = "1") {
  const page = /^\d{1,4}$/.test(requestedPage)
    ? Math.max(1, Math.min(1000, Number(requestedPage)))
    : 1;
  const result = await rows<{
    mint: string;
    symbol: string | null;
    pools: number;
    venues: number;
  }>(
    `with members as (select mint,address,dex from pools union select quote,address,dex from pools)
     select t.mint,t.symbol,count(*)::int pools,count(distinct m.dex)::int venues
     from members m join tokens t on t.mint=m.mint
     where $1='' or t.mint=$1 or strpos(lower(t.symbol),lower($1))>0
     group by t.mint order by count(distinct m.dex) desc,count(*) desc,t.mint
     limit 101 offset $2`,
    [q.slice(0, 100), (page - 1) * 100],
  );
  return { items: result.slice(0, 100), page, hasNext: result.length > 100 };
}
export type PoolOnchainInstruction = {
  signature: string;
  ordinal: number;
  block_time: string | null;
  slot: string | null;
  program: string;
  instruction: string;
  kind: "add" | "remove";
  version: string;
  direction_matched: boolean;
  vaults: {
    vault: string;
    mint: string | null;
    delta: string | null;
    decimals: number | null;
  }[];
};
export function poolOnchainInstructions(pool: string) {
  address.parse(pool);
  return rows<PoolOnchainInstruction>(
    `select d.signature,d.ordinal,r.block_time,r.slot,d.program,d.instruction,d.kind,d.version,d.direction_matched,d.vaults
     from decoded_liquidity d join rpc_transactions r on r.signature=d.signature
     join pool_programs p on p.pool=d.pool and p.program=d.program
     where d.pool=$1 and r.status='found_success' and d.pool=any(r.accounts)
     order by r.block_time desc nulls last,d.checked_at desc,d.signature limit 20`,
    [pool],
  );
}
export function ecosystemSummary(dex = "") {
  return first(
    `with anchor as(select max(captured_at) at from market_latest where active and ($1='' or dex=$1)),
    scoped as(select m.*,coalesce(m.captured_at between a.at-interval '1 hour' and a.at,false) comparable
      from market_latest m cross join anchor a where m.active and ($1='' or m.dex=$1))
    select count(*)::int pools,(select count(*)::int from pools where ($1='' or dex=$1)) discovered,
      count(distinct dex)::int protocols,
      (select count(distinct mint)::int from (select mint from scoped union select quote from scoped) t) tokens,
      sum(reserve) filter(where comparable) reserve,sum(volume) filter(where comparable) volume,
      count(reserve) filter(where comparable)::int priced,
      count(*) filter(where not comparable)::int outside_window,
      (select at from anchor) as_of from scoped`,
    [dex],
  );
}
export function protocolTable() {
  return rows(`with anchor as(select max(captured_at) at from market_latest where active),
    scoped as(select m.*,coalesce(m.captured_at between a.at-interval '1 hour' and a.at,false) comparable from market_latest m cross join anchor a)
    select d.*,coalesce(m.n,0) n,coalesce(m.active,0) active,m.reserve,m.volume,m.priced,m.volume_priced,m.activity_priced,m.oldest,m.stale,m.as_of,m.buys,m.sells,(select at from anchor) comparison_at
    from protocols d left join lateral(select count(*)::int n,count(*) filter(where active)::int active,
      sum(reserve) filter(where active and comparable) reserve,
      count(reserve) filter(where active and comparable)::int priced,
      sum(volume) filter(where active and comparable) volume,
      count(volume) filter(where active and comparable)::int volume_priced,
      count(*) filter(where active and comparable and transactions->>'buys' is not null and transactions->>'sells' is not null)::int activity_priced,
      min(captured_at) filter(where active and comparable) oldest,
      count(*) filter(where active and not comparable)::int stale,
      sum((transactions->>'buys')::bigint) filter(where active and comparable) buys,
      sum((transactions->>'sells')::bigint) filter(where active and comparable) sells,
      max(captured_at) filter(where active) as_of from scoped where dex=d.id)m on true order by m.reserve desc nulls last,d.name`);
}
export async function marketList(q: Record<string, string> = {}) {
  return (await marketPage(q)).items;
}
export async function marketPage(q: Record<string, string> = {}) {
  const numeric = (key: string) =>
    /^\d{1,16}(\.\d{1,8})?$/.test(q[key] || "") ? q[key] : null;
  const page = /^\d{1,4}$/.test(q.page || "")
    ? Math.max(1, Math.min(1000, Number(q.page)))
    : 1;
  const result = await rows(
    `select m.*,r.program,d.name venue from market_latest m left join protocols d on d.id=m.dex left join pool_programs r on r.pool=m.address
    where ($1='' or m.dex=$1) and ($2='' or m.mint=$2 or m.quote=$2 or m.address=$2 or strpos(lower(normalize(m.name,NFKC)),lower(normalize($2,NFKC)))>0)
    and ($3::numeric is null or reserve>=$3) and ($4::numeric is null or market_cap>=$4) and ($5::numeric is null or m.created_at>=now()-$5*interval '1 day')
    and ($6=false or m.active) and ($7=false or abs(change_h24)>=20)
    order by m.active desc,m.reserve desc nulls last,m.address limit 101 offset $8`,
    [
      (q.dex || "").slice(0, 100),
      (q.q || "").slice(0, 100),
      numeric("reserve"),
      numeric("cap"),
      numeric("days"),
      q.active === "yes",
      q.anomaly === "yes",
      (page - 1) * 100,
    ],
  );
  return { items: result.slice(0, 100), page, hasNext: result.length > 100 };
}
export async function tokenMarkets(mint: string) {
  address.parse(mint);
  type TokenMarketPool = PricePool & {
    name: string;
    quote: string;
  };
  const [token, counts, pools, history, events, holder] = await Promise.all([
    first("select * from tokens where mint=$1", [mint]),
    first<{ total: number; protocols: number }>(
      "select count(*)::int total,count(distinct dex)::int protocols from pools where mint=$1 or quote=$1",
      [mint],
    ),
    rows<TokenMarketPool>(
      "select m.*,r.program from market_latest m left join pool_programs r on r.pool=m.address where m.mint=$1 or m.quote=$1 order by reserve desc nulls last,address limit 250",
      [mint],
    ),
    rows(
      `select p.address,p.name,p.dex,p.created_at t,'Pool created' kind from pools p where (p.mint=$1 or p.quote=$1) and created_at is not null order by created_at,address limit 150`,
      [mint],
    ),
    rows<{
      id: string | null;
      name: string;
      dex: string;
      t: string;
      kind: "add" | "remove";
      signature: string;
      source_id: string;
      receipt: string | null;
    }>(
      `select i.id,p.name,p.dex,e.t,e.kind,e.signature,e.source_id,r.status receipt
       from liquidity_events e join pools p on p.address=e.pool
       left join investigations i on i.pool=e.pool and i.provider_id=e.provider_id
       left join rpc_transactions r on r.signature=e.signature and p.address=any(r.accounts)
       where p.mint=$1 or p.quote=$1
       order by e.t desc,e.provider_id desc limit 60`,
      [mint],
    ),
    first(
      "select observed_at,holders,source from holder_observations where mint=$1 order by observed_at desc limit 1",
      [mint],
    ),
  ]);
  return { token, counts, pools, history, events, holder };
}
export function flowLedger(dex = "", hours = 24, kind = "") {
  return rows<{
    dex: string;
    name: string;
    mint: string;
    pool: string;
    provider_id: string;
    t: string;
    kind: string;
    usd: string | null;
    signature: string;
    actor: string | null;
    status: string | null;
    valuation_status: string;
  }>(
    `select p.dex,p.name,p.mint,e.pool,e.provider_id,e.t,e.kind,e.usd,e.signature,e.actor,r.status,coalesce(v.valuation_status,'Unavailable') valuation_status from liquidity_events e join pools p on p.address=e.pool left join rpc_transactions r on r.signature=e.signature left join event_valuations v using(pool,provider_id) where e.t>=now()-$2*interval '1 hour' and ($1='' or p.dex=$1) and ($3='' or e.kind=$3) order by e.t desc,e.provider_id limit 75`,
    [dex, hours, kind],
  );
}
export function protocolFlows(dex = "", hours = 24, kind = "") {
  return rows<{
    dex: string;
    name: string;
    adds: number;
    removes: number;
    added_usd: string | null;
    removed_usd: string | null;
    flagged: number;
    unpriced: number;
    latest: string;
  }>(
    `select v.dex,d.name,count(*) filter(where v.kind='add')::int adds,
      count(*) filter(where v.kind='remove')::int removes,
      sum(v.usd) filter(where v.kind='add' and v.valuation_status<>'Flagged') added_usd,
      sum(v.usd) filter(where v.kind='remove' and v.valuation_status<>'Flagged') removed_usd,
      count(*) filter(where v.valuation_status='Flagged')::int flagged,
      count(*) filter(where v.usd is null)::int unpriced,max(v.t) latest
     from event_valuations v join protocols d on d.id=v.dex and d.direct_events
     where v.t>=now()-$2*interval '1 hour'
       and ($1='' or v.dex=$1) and ($3='' or v.kind=$3)
     group by v.dex,d.name order by count(*) desc,v.dex limit 30`,
    [dex, hours, kind],
  );
}
export function historicalReserves(dex = "") {
  // Pair the same pool, then restrict all current legs to a shared capture window.
  return rows(
    `with anchor as(select max(captured_at) at from market_latest where active and ($1='' or dex=$1))
    select m.dex,count(*)::int pairs,sum(past.reserve) before,sum(m.reserve) current,sum(m.reserve-past.reserve) delta,min(past.captured_at) earliest,max(m.captured_at) latest
      from market_latest m cross join anchor a join lateral(select s.reserve,s.captured_at from pool_snapshots s where s.pool=m.address and s.captured_at<=m.captured_at-interval '1 hour' and s.captured_at>=m.captured_at-interval '90 minutes' and s.reserve is not null order by s.captured_at desc limit 1) past on true
      where m.active and m.reserve is not null and m.captured_at between a.at-interval '1 hour' and a.at and ($1='' or m.dex=$1)
      group by m.dex order by abs(sum(m.reserve-past.reserve)) desc`,
    [dex],
  );
}
export async function poolCapabilities(pool: string) {
  const r = await first(
    `select m.*,d.name venue,d.direct_events,r.program,r.slot,h.state price_check,h.next_attempt,
      exists(select 1 from candles c where c.pool=m.address and c.mint=m.mint and c.start_at>=now()-interval '7 days') bars,
      (select status from coverage_windows where scope=m.address and kind='trades' order by hi desc,created_at desc limit 1) trades,
      (select status from coverage_windows where scope=m.address and kind='liquidity' order by hi desc,created_at desc limit 1) liquidity,
      exists(select 1 from liquidity_events l join rpc_transactions x on x.signature=l.signature where l.pool=m.address and x.status='found_success' and m.address=any(x.accounts)) rpc,
      exists(select 1 from decoded_liquidity x join rpc_transactions tx on tx.signature=x.signature where x.pool=m.address and x.program=r.program and tx.status='found_success' and m.address=any(tx.accounts)) decoded,
      exists(select 1 from decoded_liquidity x join rpc_transactions tx on tx.signature=x.signature where x.pool=m.address and x.program=r.program and x.direction_matched and tx.status='found_success' and m.address=any(tx.accounts)) decoded_direction,
      (select o.holders from holder_observations o where o.mint=m.mint order by observed_at desc limit 1) holders,
      exists(select 1 from holder_observations o where o.mint=m.mint) holder_checked,
      (select count(*)::int from (select 1 from pool_snapshots s where s.pool=m.address and s.reserve is not null limit 2) s) reserves,
      exists(select 1 from investigations i where i.pool=m.address) investigation,
      exists(select 1 from investigations i join investigation_metrics im on im.investigation=i.id where i.pool=m.address and im.metrics->'peer'->>'value' is not null) study,
      (exists(select 1 from liquidity_events a join liquidity_events b on ${migrationPair} where a.pool=m.address and a.t>=now()-interval '7 days') or
       exists(select 1 from liquidity_events b join liquidity_events a on ${migrationPair} where b.pool=m.address and b.t>=now()-interval '7 days' and a.t>=now()-interval '7 days')) candidate
    from market_latest m left join protocols d on d.id=m.dex left join pool_programs r on r.pool=m.address
    left join pool_history_checks h on h.pool=m.address where m.address=$1`,
    [pool],
  );
  if (!r) return null;
  const jobs = await rows<{ kind: string; status: string }>(
    `select distinct on(kind) kind,status from jobs
    where ((payload ? 'pool' and payload->>'pool'=$1) or (kind='token_context' and payload->>'mint'=$2))
    order by kind,(status='running') desc,(status='queued') desc,created_at desc`,
    [pool, r.mint],
  );
  const state = (kind: string) => jobs.find((j) => j.kind === kind)?.status;
  const waiting = (kind: string) => {
    const s = state(kind);
    if (s === "queued") return "Queued";
    if (s === "running") return "Collecting";
    if (s === "failed") return "Collection failed";
    return r.active ? "No stored coverage" : "Outside active sample";
  };
  const windowState = (coverage: string | null, kind: string) =>
    coverage === "complete"
      ? "Available"
      : coverage === "partial"
        ? "Partial coverage"
        : coverage === "unsupported"
          ? "Unsupported"
          : coverage === "unavailable"
            ? "Currently unavailable"
            : waiting(kind);
  const direct = r.direct_events || documentsEvents(r.venue || "");
  const details = [
    [
      "Market snapshots",
      !r.captured_at
        ? "No snapshot"
        : Date.now() - Date.parse(r.captured_at) > 3600000
          ? "Last seen over 1h ago"
          : "Available",
      "Latest market observation from CoinGecko.",
    ],
    [
      "Historical price",
      r.bars
        ? "Available"
        : r.price_check === "degraded"
          ? "Temporarily degraded"
          : r.price_check === "no_observations"
            ? "No candles in window"
            : r.price_check === "collecting" &&
                Date.parse(r.next_attempt) > Date.now()
              ? "Collecting"
              : waiting("pool_history"),
      "Closed USD candles for the base mint during the last seven days.",
    ],
    [
      "Historical trades",
      windowState(r.trades, "market_trades"),
      "Coverage of the latest requested trade window. A completed window can contain zero trades.",
    ],
    [
      "Liquidity snapshots",
      r.reserve != null ? "Available" : "No reserve reported",
      "USD reserve reported in the latest pool snapshot.",
    ],
    [
      "Direct liquidity events",
      direct || r.liquidity
        ? windowState(r.liquidity, "liquidity")
        : "Unsupported",
      "CoinGecko provides direct deposit and withdrawal history for PumpSwap and Meteora DAMM v2.",
    ],
    [
      "Direct-event transaction association",
      direct ? (r.rpc ? "Available" : "No matched receipt") : "Unsupported",
      "A CoinGecko direct liquidity event has a successful finalized transaction listing this pool account. Independently decoded Solana instructions are reported separately.",
    ],
    [
      "Decoded onchain liquidity instruction",
      r.decoded_direction
        ? "Available"
        : r.decoded
          ? "Partial coverage"
          : "Currently unavailable",
      "Stored finalized instruction samples must list this pool, match its verified program owner and include token-vault balance evidence. This is not a complete transaction history.",
    ],
    [
      "Holder count",
      r.holders != null
        ? "Available"
        : r.holder_checked
          ? "Provider omitted count"
          : waiting("token_context"),
      "Latest holder count returned for the base token mint.",
    ],
    [
      "Reserve history",
      r.reserves >= 2
        ? "Available"
        : r.reserves === 1
          ? "One snapshot"
          : "No reserve observations",
      "Comparing reserves requires two priced snapshots captured at different times.",
    ],
    [
      "Migration evidence",
      r.candidate ? "Candidate found" : "No matching event pair",
      "A candidate needs a withdrawal and a similar deposit for the same mint in another pool within 30 minutes during the last seven days. A verified migration requires a transaction trail.",
    ],
    [
      "Matched event studies",
      r.study
        ? "Available"
        : r.investigation
          ? "No matched result"
          : "No qualifying event",
      "A measured response needs a qualifying withdrawal and at least three eligible peers with aligned price observations.",
    ],
  ];
  return {
    program: r.program,
    implementation: programs[r.program],
    slot: r.slot,
    capabilities: details.map(([label, value]) => [label, value]),
    details,
  };
}

const migrationPair = `a.kind='remove' and b.kind='add' and a.pool<>b.pool and a.base_mint=b.base_mint
  and b.t between a.t and a.t+interval '30 minutes' and a.base_amount>0 and b.base_amount between a.base_amount*0.8 and a.base_amount/0.8`;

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
    withdrawal_receipt: boolean;
    deposit_receipt: boolean;
    withdrawal_source: string;
    deposit_source: string;
    shared_token_account: string | null;
  }>(
    `select a.pool outgoing,b.pool incoming,a.t withdrawal,b.t deposit,a.signature ws,b.signature ds,a.base_mint mint,a.base_amount out_amount,b.base_amount in_amount,(nullif(trim(a.actor),'')=nullif(trim(b.actor),'')) same_actor,p.name origin,p.dex odex,q.name destination,q.dex ddex,extract(epoch from b.t-a.t)::int seconds,
    coalesce(ra.status='found_success' and a.pool=any(ra.accounts),false) withdrawal_receipt,
    coalesce(rb.status='found_success' and b.pool=any(rb.accounts),false) deposit_receipt,
    a.source_id withdrawal_source,b.source_id deposit_source,
    (select d.account from rpc_token_deltas d join rpc_token_deltas e
      on e.account=d.account and e.mint=d.mint and e.owner=d.owner and e.decimals=d.decimals
      where d.signature=a.signature and e.signature=b.signature and d.mint=a.base_mint
        and d.delta_raw>0 and e.delta_raw<0
        and e.delta_raw*-1 between d.delta_raw*0.8 and d.delta_raw/0.8
      order by d.account limit 1) shared_token_account
  from liquidity_events a join liquidity_events b on ${migrationPair}
  join pools p on p.address=a.pool join pools q on q.address=b.pool
  left join rpc_transactions ra on ra.signature=a.signature
  left join rpc_transactions rb on rb.signature=b.signature
  where a.t>=now()-$2*interval '1 hour' and ($1='' or p.dex=$1 or q.dex=$1)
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
      withdrawalReceipt: x.withdrawal_receipt,
      depositReceipt: x.deposit_receipt,
    }),
  }));
}
import { classifyMigration } from "../domain/migration";
