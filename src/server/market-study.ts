import { first, rows, hash, transaction } from "./db";
import {
  summarizeMarkets,
  type MarketInput,
  type MarketStudyKind,
} from "../domain/market-study";
import { summarizeResilience } from "../domain/resilience";
import { resilienceInputs } from "./resilience";
import {
  summarizeLifecycle,
  type LifecyclePoolInput,
  type LifecycleEventInput,
  LIFECYCLE_POOL_LIMIT,
  LIFECYCLE_EVENT_LIMIT,
} from "../domain/lifecycle-study";
import { address } from "../domain/schemas";
export type EditionKind = MarketStudyKind | "resilience" | "lifecycle";
async function captureResilience(asOf: string, requireCoverage = true) {
  const inputs = await resilienceInputs(asOf);
  if (inputs.length > 500) throw new Error("RESILIENCE_SAMPLE_LIMIT");
  const result = summarizeResilience(inputs);
  if (requireCoverage && (result.eligible < 5 || result.protocols < 2))
    throw new Error("RESILIENCE_COVERAGE_REQUIRED");
  return { inputs, result };
}
export async function publicResiliencePreview() {
  const asOf = new Date().toISOString();
  return { ...(await captureResilience(asOf, false)), asOf };
}
export async function publicLifecyclePreview(mint: string) {
  address.parse(mint);
  const asOf = new Date().toISOString();
  return { ...(await captureLifecycle(mint, asOf)), asOf };
}
export async function freezeMarkets(kind: EditionKind, mint?: string) {
  return transaction(async () => {
    const cohort = await first(
      "select id,as_of from monitor_cohorts where criteria ? 'dexes' order by as_of desc limit 1",
    );
    if (!cohort) throw new Error("MULTI_DEX_COHORT_REQUIRED");
    const asOf = (await first("select now() as at")).at as string;
    const { inputs, result } =
      kind === "resilience"
        ? await captureResilience(asOf)
        : kind === "lifecycle"
          ? await captureLifecycle(address.parse(mint), asOf)
          : await captureMarkets(cohort.id, asOf, kind);
    const inputDigest = hash({
      kind,
      cohort: cohort.id,
      inputs,
      method: result.method,
    });
    const existing = await first(
      "select id from market_studies where input_digest=$1",
      [inputDigest],
    );
    if (existing) return existing.id as string;
    const record = await first(
      "insert into market_studies(kind,cohort,as_of,input_digest,inputs,result,result_digest) values($1,$2,$3,$4,$5,$6,$7) on conflict(input_digest) do nothing returning id",
      [
        kind,
        cohort.id,
        asOf,
        inputDigest,
        JSON.stringify(inputs),
        result,
        hash(result),
      ],
    );
    return (
      record ??
      (await first("select id from market_studies where input_digest=$1", [
        inputDigest,
      ]))
    ).id as string;
  }, true);
}
export async function verifyMarketStudy(id: string) {
  const s = await first("select * from market_studies where id=$1", [id]);
  if (!s) throw new Error("NOT_FOUND");
  const result =
    s.kind === "resilience"
      ? summarizeResilience(s.inputs)
      : s.kind === "lifecycle"
        ? summarizeLifecycle(s.inputs, s.as_of)
        : summarizeMarkets(s.inputs, s.kind, s.result.method);
  if (
    hash({
      kind: s.kind,
      cohort: s.cohort,
      inputs: s.inputs,
      method: result.method,
    }) !== s.input_digest ||
    hash(result) !== s.result_digest ||
    hash(s.result) !== s.result_digest
  )
    throw new Error("FROZEN_METRIC_MISMATCH");
  return {
    id,
    digest: s.result_digest,
    eligible: result.eligible,
    protocols: result.protocols,
  };
}
export async function publishMarkets(
  id: string,
  digest: string,
  reviewed: boolean,
) {
  if (!reviewed) throw new Error("REVIEW_REQUIRED");
  return transaction(async () => {
    const verified = await verifyMarketStudy(id);
    if (digest !== verified.digest) throw new Error("REVISION_CONFLICT");
    await rows(
      "insert into market_publications(study) values($1) on conflict do nothing",
      [id],
    );
    return verified;
  });
}
export function marketReports(q = "", drafts = false) {
  return rows<{
    id: string;
    title: string;
    published_at: string | null;
    as_of: string;
    kind: EditionKind;
    mint: string | null;
    symbol: string | null;
  }>(
    `select s.id,s.result->>'title' title,s.result->>'mint' mint,t.symbol,s.as_of,s.kind,p.published_at
     from market_studies s left join market_publications p on p.study=s.id
     left join tokens t on t.mint=s.result->>'mint'
     where ($1 or p.study is not null) and
       (strpos(lower(s.result->>'title'),lower($2))>0 or
        strpos(lower(coalesce(s.result->>'mint','')),lower($2))>0 or
        strpos(lower(coalesce(t.symbol,'')),lower($2))>0)
     order by s.created_at desc limit 30`,
    [drafts, q.slice(0, 100)],
  );
}
export function marketReport(id: string, drafts = false) {
  return first<{
    id: string;
    cohort: string;
    as_of: string;
    input_digest: string;
    result_digest: string;
    kind: EditionKind;
    result:
      | ReturnType<typeof summarizeMarkets>
      | ReturnType<typeof summarizeResilience>
      | ReturnType<typeof summarizeLifecycle>;
    published_at: string | null;
    refs: { pool: string; source: string | null; captured: string | null }[];
  }>(
    `select s.id,s.kind,s.cohort,s.as_of,s.input_digest,s.result_digest,s.result,p.published_at,(select jsonb_agg(jsonb_build_object('pool',x->>'pool','source',x->>'source','captured',x->>'captured') order by x->>'pool') from jsonb_array_elements(s.inputs) x) refs from market_studies s left join market_publications p on p.study=s.id where s.id=$1 and ($2 or p.study is not null)`,
    [id, drafts],
  );
}

async function captureLifecycle(mint: string, asOf: string) {
  const pools = await rows<
    Omit<LifecyclePoolInput, "events"> & { events?: LifecycleEventInput[] }
  >(
    `select p.address pool,$1::text "tokenMint",p.dex,p.name,
       case when p.mint=$1 then 'base' else 'quote' end role,
       p.created_at created,p.discovered_at discovered,p.source_id source,
       s.source_id "snapshotSource",s.captured_at captured,s.reserve
     from pools p left join lateral(
       select source_id,captured_at,reserve from pool_snapshots s
       where s.pool=p.address and s.captured_at<=$2 and s.captured_at>=$2::timestamptz-interval '60 minutes'
       order by s.captured_at desc limit 1
     ) s on true
     where (p.mint=$1 or p.quote=$1) and p.discovered_at<=$2
     order by p.created_at nulls last,p.address limit $3`,
    [mint, asOf, LIFECYCLE_POOL_LIMIT + 1],
  );
  if (pools.length > LIFECYCLE_POOL_LIMIT)
    throw new Error("LIFECYCLE_POOL_LIMIT");
  if (pools.length < 3 || new Set(pools.map((p) => p.dex)).size < 2)
    throw new Error("LIFECYCLE_COVERAGE_REQUIRED");
  const events = await rows<LifecycleEventInput & { pool: string }>(
    `select e.pool,e.provider_id "providerId",e.signature,e.t,e.kind,e.usd,
      e.source_id source,coalesce(r.status='found_success' and e.pool=any(r.accounts),false) "rpcMatched"
     from liquidity_events e left join rpc_transactions r on r.signature=e.signature
     where e.pool=any($1::text[]) and e.t<=$2
     order by e.t,e.pool,e.provider_id limit $3`,
    [pools.map((p) => p.pool), asOf, LIFECYCLE_EVENT_LIMIT + 1],
  );
  if (events.length > LIFECYCLE_EVENT_LIMIT)
    throw new Error("LIFECYCLE_EVENT_LIMIT");
  const byPool = new Map<string, LifecycleEventInput[]>();
  for (const { pool, ...event } of events) {
    const list = byPool.get(pool) ?? [];
    list.push(event);
    byPool.set(pool, list);
  }
  const inputs: LifecyclePoolInput[] = pools.map((p) => ({
    ...p,
    events: byPool.get(p.pool) ?? [],
  }));
  const result = summarizeLifecycle(inputs, asOf);
  if (result.createdPools < 2) throw new Error("LIFECYCLE_COVERAGE_REQUIRED");
  return { inputs, result };
}

async function captureMarkets(
  cohortId: string,
  asOf: string,
  kind: MarketStudyKind,
  requireCoverage = true,
) {
  const inputs = await rows<MarketInput>(
    `select p.address pool,p.dex,p.mint,p.quote,p.name,s.source_id source,s.captured_at captured,s.reserve,s.volume from cohort_members m join pools p on p.address=m.pool left join lateral(select * from pool_snapshots s where s.pool=m.pool and s.captured_at<=$2 and s.captured_at>=$2::timestamptz-interval '60 minutes' order by s.captured_at desc limit 1)s on true where m.cohort=$1 and m.selected order by p.address`,
    [cohortId, asOf],
  );
  const result = summarizeMarkets(inputs, kind);
  if (requireCoverage && (result.eligible < 2 || result.protocols < 2))
    throw new Error("INSUFFICIENT_PROTOCOL_COVERAGE");
  return { inputs, result };
}

export async function publicMarketPreview(kind: MarketStudyKind) {
  const cohort = await first<{ id: string; as_of: string }>(
    "select id,as_of from monitor_cohorts where criteria ? 'dexes' order by as_of desc limit 1",
  );
  if (!cohort) return null;
  const asOf = new Date().toISOString();
  return {
    ...(await captureMarkets(cohort.id, asOf, kind, false)),
    cohort: cohort.id,
    asOf,
    cohortAt: cohort.as_of,
  };
}

export async function publishedSensitivity(id: string) {
  const edition = await first<{
    inputs: MarketInput[];
    input_digest: string;
    result_digest: string;
    as_of: string;
    cohort: string;
  }>(
    "select s.inputs,s.input_digest,s.result_digest,s.as_of,s.cohort from market_studies s join market_publications p on p.study=s.id where s.id=$1 and s.kind='activity'",
    [id],
  );
  if (!edition) return null;
  const { reserveSensitivity } = await import("../domain/market-study");
  const result = reserveSensitivity(edition.inputs);
  if (!result) return null;
  return {
    result,
    digest: hash({ inputDigest: edition.input_digest, result }),
    inputDigest: edition.input_digest,
    asOf: edition.as_of,
  };
}
