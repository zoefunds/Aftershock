import { first, rows, transaction } from "./db";
import { rpcEvidence } from "./provider";
import {
  sec,
  iso,
  storeBenchmark,
  storeCandles,
  storeTrades,
} from "./ingestion";
import {
  aligned,
  completeness,
  concentration,
  covered,
  difference,
  horizons,
  intensity,
  match,
  missing,
  ok,
  prices,
  quantile,
  replenishment,
  response,
  sum,
  type Bar,
  type Candidate,
  type Flow,
  type Point,
  type Snapshot,
  type Trade,
  type Window,
} from "../domain/analytics";
import { enqueue } from "./queue";
export async function eventById(id: string) {
  return first(
    `select i.*,l.usd,l.signature,l.actor,l.kind,l.source_id,p.mint,p.quote,p.name,p.dex,p.created_at,
      coalesce(r.status,'not_checked') rpc_status,coalesce(e.association,'not_established') association,
      coalesce(e.semantic,'not_checked') semantic,r.slot,r.block_time,r.retrieved_at,r.programs,
      r.token_balances_checked_at,r.token_balance_count,
      (select jsonb_agg(jsonb_build_object('name',d.instruction,'program',d.program,'version',d.version,'direction',d.direction_matched,'kind',d.kind,'vaults',d.vaults) order by d.ordinal) from decoded_liquidity d where d.signature=l.signature and d.pool=i.pool) decoded,
      (select jsonb_agg(jsonb_build_object('account',d.account,'mint',d.mint,'owner',d.owner,'delta',d.delta_raw::text,'decimals',d.decimals,'version',d.decoder_version) order by abs(d.delta_raw) desc)
       from (select * from rpc_token_deltas where signature=l.signature order by abs(delta_raw) desc limit 20) d) token_deltas
    from investigations i join pools p on p.address=i.pool join liquidity_events l using(pool,provider_id)
    left join investigation_evidence e on e.investigation=i.id left join rpc_transactions r on r.signature=l.signature where i.id=$1`,
    [id],
  );
}
export async function enrich(id: string) {
  const e = await eventById(id);
  if (!e) throw new Error("EVENT_MISSING");
  const t0 = sec(e.t0),
    now = Math.floor(Date.now() / 1000),
    hi = Math.min(t0 + 86400, now);
  await rows("update investigations set status='enriching' where id=$1", [id]);
  const tx = await rpcEvidence(e.signature, e.pool);
  await rows(
    "insert into investigation_evidence(investigation,source_id,signature,association) values($1,$2,$3,$4) on conflict(investigation) do update set association=excluded.association where excluded.association='matched' or investigation_evidence.association<>'matched'",
    [id, e.source_id, e.signature, tx.association],
  );
  await storeCandles(e.pool, e.mint, t0 - 4200, hi);
  // Split benchmark requests into sub-day windows to preserve supported intraday resolution.
  const boundary = Math.min(hi, t0 + 43200);
  await storeBenchmark(t0 - 4200, boundary);
  if (boundary < hi) await storeBenchmark(boundary - 600, hi);
  if (t0 < hi) {
    const end = Math.min(t0 + 1800, hi);
    await storeTrades(e.pool, t0, end);
    if (end < hi) await storeTrades(e.pool, end, hi);
  }
  const latest = await eventById(id);
  const analysis = await calculate(latest, hi);
  await transaction(async () => {
    for (const result of analysis)
      await rows(
        "insert into investigation_metrics(investigation,horizon,metrics) values($1,$2,$3) on conflict(investigation,horizon) do update set metrics=excluded.metrics,computed_at=now()",
        [id, result.horizon, result],
      );
    await rows("update investigations set status=$2,as_of=$3 where id=$1", [
      id,
      analysis.every((x) => x.coverage.passed === x.coverage.applicable)
        ? "ready"
        : "partial",
      iso(hi),
    ]);
    await enqueue(
      "related_history",
      "related:" + id + ":" + Math.floor(hi / 3600),
      { pool: e.pool, mint: e.mint, t0: String(t0), hi: String(hi) },
      7,
    );
    const next = horizons.find((h) => t0 + h > now);
    if (next)
      await enqueue(
        "enrich",
        "mature:" + id + ":" + next,
        { id },
        6,
        new Date((t0 + next + 300) * 1000),
      );
  });
  return {
    horizons: analysis.length,
    rpc: tx.status,
    matched: analysis.some((x) => x.peer.value !== null),
  };
}
export async function captureInputs(
  e: NonNullable<Awaited<ReturnType<typeof eventById>>>,
  asOf: number,
  cohortId?: string,
) {
  const t0 = sec(e.t0),
    hi = Math.min(t0 + 86400, asOf);
  const cohort =
    cohortId ??
    (
      await first(
        "select cohort from cohort_members m join monitor_cohorts c on c.id=m.cohort where m.pool=$1 and m.selected order by c.as_of asc limit 1",
        [e.pool],
      )
    )?.cohort;
  const members = await rows(
    "select p.* from cohort_members m join pools p on p.address=m.pool where m.cohort=$1 and selected order by p.address",
    [cohort],
  );
  const addresses = Array.from(
    new Set([e.pool, ...members.map((m) => m.address)]),
  );
  // A study can hold a repeatable-read transaction on a single pg client.
  const bars = await rows(
    "select pool,extract(epoch from start_at)::int as t,o,h,l,c,v,source_id as source from candles cdl where mint=(select p.mint from pools p where p.address=cdl.pool) and seconds=300 and pool=any($1) and start_at between $2 and $3 order by start_at,pool",
    [addresses, iso(t0 - 4200), iso(hi)],
  );
  const snapshots = await rows(
    "select pool,extract(epoch from captured_at)::int as t,reserve,source_id as source from pool_snapshots where pool=any($1) and captured_at between $2 and $3 order by captured_at",
    [addresses, iso(t0 - 600), iso(t0)],
  );
  const windows = await rows(
    "select scope,kind,extract(epoch from lo)::int as lo,extract(epoch from hi)::int as hi,status from coverage_windows where scope=any($1) and lo<=$3 and hi>=$2",
    [addresses, iso(t0 - 3600), iso(hi)],
  );
  const shocks = await rows(
    "select pool,extract(epoch from t0)::int as t from investigations where pool=any($1) and t0 between $2 and $3",
    [addresses, iso(t0 - 3600), iso(hi)],
  );
  const flows = await rows<Flow & { id: string }>(
    "select provider_id as id,extract(epoch from t)::int as t,kind,usd,source_id as source from liquidity_events where pool=$1 and t between $2 and $3 order by t,provider_id",
    [e.pool, iso(t0), iso(hi)],
  );
  const trades = await rows<Trade>(
    "select extract(epoch from t)::int as t,usd,actor,anomalous,from_mint as from,to_mint as to from trades where pool=$1 and t between $2 and $3 order by t,provider_id",
    [e.pool, iso(t0), iso(hi)],
  );
  const sol = await rows<Point>(
    "select extract(epoch from t)::double precision as t,price as p,source_id as source from benchmark_points where t between $1 and $2 order by t",
    [iso(t0 - 4200), iso(hi)],
  );
  return {
    e: {
      pool: e.pool,
      mint: e.mint,
      quote: e.quote,
      dex: e.dex,
      created_at: e.created_at,
      t0: e.t0,
      usd: e.usd,
      source_id: e.source_id,
      provider_id: e.provider_id,
      rpc_status: e.rpc_status,
      association: e.association,
    },
    t0,
    asOf,
    members,
    bars,
    snapshots,
    windows,
    shocks,
    flows,
    trades,
    sol,
  };
}
export type EventInputs = Awaited<ReturnType<typeof captureInputs>>;
export async function calculate(
  e: NonNullable<Awaited<ReturnType<typeof eventById>>>,
  asOf: number,
  cohortId?: string,
) {
  return deriveMetrics(await captureInputs(e, asOf, cohortId));
}
export function deriveMetrics({
  e,
  t0,
  asOf,
  members,
  bars,
  snapshots,
  windows,
  shocks,
  flows,
  trades,
  sol,
}: EventInputs) {
  const win = (pool: string, kind: string) =>
    windows.filter((w) => w.scope === pool && w.kind === kind) as Window[];
  const candidates: Candidate[] = members.map((p) => ({
    pool: p.address,
    mint: p.mint,
    quote: p.quote,
    dex: p.dex,
    created: p.created_at ? sec(p.created_at) : null,
    bars: bars.filter((b) => b.pool === p.address) as Bar[],
    reserve: snapshots.filter((s) => s.pool === p.address) as Snapshot[],
    baselineClear:
      covered(win(p.address, "liquidity"), t0 - 3600, t0) &&
      !shocks.some(
        (s) => s.pool === p.address && s.t >= t0 - 3600 && s.t <= t0,
      ),
  }));
  const treated = candidates.find((c) => c.pool === e.pool) ?? {
    pool: e.pool,
    mint: e.mint,
    quote: e.quote,
    dex: e.dex,
    created: e.created_at ? sec(e.created_at) : null,
    bars: bars.filter((b) => b.pool === e.pool) as Bar[],
    reserve: snapshots.filter((s) => s.pool === e.pool) as Snapshot[],
    baselineClear: false,
  };
  const matching = match(treated, candidates, t0),
    points = prices(treated.bars);
  return horizons.map((h) => {
    const raw = response(points, t0, h, asOf),
      benchmark = response(sol, t0, h, asOf, true),
      solAdjusted = difference(raw, benchmark);
    const controls = matching.peers.map((p) => {
      const series = prices(candidates.find((c) => c.pool === p.pool)!.bars);
      return {
        ...p,
        raw: response(series, t0, h, asOf),
        pre: aligned(series, t0),
        post: aligned(series, t0 + h),
        subsequentShock: shocks.some(
          (s) => s.pool === p.pool && s.t > t0 && s.t <= t0 + h,
        ),
      };
    });
    const valid = controls.flatMap((p) =>
      p.raw.value === null ? [] : [p.raw.value],
    );
    const median = valid.length >= 3 ? quantile(valid, 0.5) : null;
    const peer = difference(
      raw,
      median === null
        ? missing(matching.reason || "CONTROL_OUTCOME_COVERAGE", "percent")
        : ok(median, "percent"),
    );
    const clean = controls
      .filter((c) => !c.subsequentShock && c.raw.value !== null)
      .map((c) => c.raw.value!);
    const lwi = intensity(e.usd, treated.reserve, t0);
    const liquidityComplete = covered(win(e.pool, "liquidity"), t0, t0 + h);
    const lrr = replenishment(e.usd, flows, t0, h, liquidityComplete, asOf);
    const tradeComplete = covered(win(e.pool, "trades"), t0, t0 + h);
    const trading = concentration(
      trades.filter((t) => t.t >= t0 && t.t <= t0 + h),
      e.mint,
      tradeComplete && t0 + h <= asOf,
    );
    const follow = flows.filter((f) => f.t > t0 && f.t <= t0 + h);
    const net =
      liquidityComplete && t0 + h <= asOf && follow.every((f) => f.usd !== null)
        ? ok(
            sum(follow.map((f) => (f.kind === "remove" ? "-" : "") + f.usd)),
            "usd",
          )
        : missing("LIQUIDITY_COVERAGE_OR_VALUE", "usd");
    const pre = aligned(points, t0),
      post = aligned(points, t0 + h);
    const checks = completeness({
      source: "pass",
      baseline: pre ? "pass" : "missing",
      outcome:
        raw.value !== null
          ? "pass"
          : raw.status === "pending"
            ? "pending"
            : "missing",
      benchmark: benchmark.value !== null ? "pass" : "missing",
      reserve: lwi.status === "complete" ? "pass" : "missing",
      trades: tradeComplete ? "pass" : "partial",
      liquidity: liquidityComplete ? "pass" : "partial",
      transaction: e.rpc_status === "found_success" ? "pass" : "missing",
      poolAssociation: e.association === "matched" ? "pass" : "missing",
      peers: peer.value !== null ? "pass" : "missing",
    });
    return {
      horizon: h,
      asOf: iso(asOf),
      raw,
      benchmark,
      solAdjusted,
      peer,
      controlMedian: median,
      peerClean:
        clean.length >= 3
          ? difference(raw, ok(quantile(clean, 0.5)!, "percent"))
          : missing("FEWER_THAN_THREE_CLEAN_CONTROLS", "percentage_points"),
      matchingMode: matching.mode,
      controls,
      coverage: checks,
      lwi,
      lrr,
      net,
      trading,
      inputs: {
        pre,
        post: post && post.t > t0 ? post : null,
        benchmarkPre: aligned(sol, t0),
        benchmarkPost: aligned(sol, t0 + h),
        reserve: treated.reserve,
        triggerUsd: e.usd,
        triggerSource: e.source_id,
        followupSources: [...new Set(follow.map((f) => f.source))],
        sameSecondExcluded: flows.filter(
          (f) => f.t === t0 && f.id !== e.provider_id,
        ).length,
      },
    };
  });
}
