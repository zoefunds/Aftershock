import { first, rows, hash, transaction } from "./db";
import {
  summarizeMarkets,
  type MarketInput,
  type MarketStudyKind,
} from "../domain/market-study";
import { summarizeResilience } from "../domain/resilience";
import { resilienceInputs } from "./resilience";
export type EditionKind = MarketStudyKind | "resilience";
async function captureResilience(asOf: string) {
  const inputs = await resilienceInputs(asOf);
  if (inputs.length > 500) throw new Error("RESILIENCE_SAMPLE_LIMIT");
  const result = summarizeResilience(inputs);
  if (result.eligible < 5 || result.protocols < 2)
    throw new Error("RESILIENCE_COVERAGE_REQUIRED");
  return { inputs, result };
}
export async function freezeMarkets(kind: EditionKind) {
  return transaction(async () => {
    const cohort = await first(
      "select id,as_of from monitor_cohorts where criteria ? 'dexes' order by as_of desc limit 1",
    );
    if (!cohort) throw new Error("MULTI_DEX_COHORT_REQUIRED");
    const asOf = (await first("select now() as at")).at as string;
    const { inputs, result } =
      kind === "resilience"
        ? await captureResilience(asOf)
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
  }>(
    `select s.id,s.result->>'title' title,s.as_of,s.kind,p.published_at from market_studies s left join market_publications p on p.study=s.id where ($1 or p.study is not null) and strpos(lower(s.result->>'title'),lower($2))>0 order by s.created_at desc limit 30`,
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
      | ReturnType<typeof summarizeResilience>;
    published_at: string | null;
    refs: { pool: string; source: string | null; captured: string | null }[];
  }>(
    `select s.id,s.kind,s.cohort,s.as_of,s.input_digest,s.result_digest,s.result,p.published_at,(select jsonb_agg(jsonb_build_object('pool',x->>'pool','source',x->>'source','captured',x->>'captured') order by x->>'pool') from jsonb_array_elements(s.inputs) x) refs from market_studies s left join market_publications p on p.study=s.id where s.id=$1 and ($2 or p.study is not null)`,
    [id, drafts],
  );
}

async function captureMarkets(
  cohortId: string,
  asOf: string,
  kind: MarketStudyKind,
) {
  const inputs = await rows<MarketInput>(
    `select p.address pool,p.dex,p.mint,p.quote,p.name,s.source_id source,s.captured_at captured,s.reserve,s.volume from cohort_members m join pools p on p.address=m.pool left join lateral(select * from pool_snapshots s where s.pool=m.pool and s.captured_at<=$2 and s.captured_at>=$2::timestamptz-interval '60 minutes' order by s.captured_at desc limit 1)s on true where m.cohort=$1 and m.selected order by p.address`,
    [cohortId, asOf],
  );
  const result = summarizeMarkets(inputs, kind);
  if (result.eligible < 2 || result.protocols < 2)
    throw new Error("INSUFFICIENT_PROTOCOL_COVERAGE");
  return { inputs, result };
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
