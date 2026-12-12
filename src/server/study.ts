import { gzipSync, gunzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import Decimal from "decimal.js";
import { first, rows, transaction, hash } from "./db";
import {
  eventById,
  calculate,
  captureInputs,
  deriveMetrics,
  type EventInputs,
} from "./investigation";
import { iso, sec } from "./ingestion";
import { horizons, method, quantile } from "../domain/analytics";
export const title =
  "Anatomy of a Liquidity Shock: How Solana’s Long-Tail Markets Respond to Major Liquidity Withdrawals";
export type Observation = {
  id: string;
  pool: string;
  mint: string;
  name: string;
  t0: string;
  usd: string;
  signature: string;
  source: string;
  severity: string;
  rpc: string;
  association: string;
  subsequentShock: boolean;
  metrics: Awaited<ReturnType<typeof calculate>>;
};
export function statistics(values: string[]) {
  const n = values.length;
  return {
    n,
    median: quantile(values, 0.5),
    q1: quantile(values, 0.25),
    q3: quantile(values, 0.75),
    negative: values.filter((v) => new Decimal(v).lt(0)).length,
  };
}
export function summarize(observations: Observation[]) {
  return horizons.map((h) => {
    const metrics = observations.flatMap((o) =>
      o.metrics.filter((m) => m.horizon === h),
    );
    const series = (
      key: "raw" | "solAdjusted" | "peer" | "lrr" | "peerClean",
    ) =>
      statistics(
        metrics.flatMap((m) => (m[key].value === null ? [] : [m[key].value!])),
      );
    const matched = metrics.filter((m) => m.peer.value !== null);
    return {
      horizon: h,
      eligible: observations.length,
      raw: series("raw"),
      sol: series("solAdjusted"),
      peer: series("peer"),
      lrr: series("lrr"),
      uncontaminated: series("peerClean"),
      withdrawal: statistics(observations.map((o) => o.usd)),
      missing: metrics.filter((m) => m.raw.value === null).length,
      paths: {
        n: matched.length,
        treated: statistics(
          matched.map((m) => new Decimal(100).plus(m.raw.value!).toString()),
        ),
        control: statistics(
          matched.map((m) =>
            new Decimal(100).plus(m.controlMedian!).toString(),
          ),
        ),
      },
      distribution: matched.map((m) => m.peer.value),
      byMode: Object.fromEntries(
        ["full", "reduced"].map((mode) => [
          mode,
          statistics(
            matched
              .filter((m) => m.matchingMode === mode)
              .map((m) => m.peer.value!),
          ),
        ]),
      ),
    };
  });
}
export async function runStudy(
  cohortId?: string,
  asOf = iso(Math.floor(Date.now() / 1000)),
  from?: string,
) {
  return transaction(async () => {
    const cohort = await first(
      cohortId
        ? "select * from monitor_cohorts where id=$1"
        : "select * from monitor_cohorts order by as_of desc limit 1",
      cohortId ? [cohortId] : [],
    );
    if (!cohort) throw new Error("COHORT_REQUIRED");
    const start = from ?? iso(sec(asOf) - 7 * 86400);
    const members = await rows(
      "select m.pool,m.rank,m.selected,m.reason,p.mint,p.dex,p.quote,p.created_at from cohort_members m join pools p on p.address=m.pool where cohort=$1 order by rank,pool",
      [cohort.id],
    );
    const candidates = await rows(
      "select i.id,i.pool,p.mint,i.t0 from investigations i join cohort_members m on m.pool=i.pool and m.cohort=$1 and m.selected join pools p on p.address=m.pool where i.t0 between $2 and $3 order by i.t0,i.id",
      [cohort.id, start, asOf],
    );
    const used = new Set<string>(),
      observations: Observation[] = [];
    const windows: { id: string; digest: string; compressed: Buffer }[] = [];
    const excluded: { id: string; reason: string }[] = [];
    for (const c of candidates) {
      if (used.has(c.mint)) {
        excluded.push({ id: c.id, reason: "EARLIEST_EVENT_PER_MINT" });
        continue;
      }
      used.add(c.mint);
      const e = await eventById(c.id);
      const input = await captureInputs(e, sec(asOf), cohort.id);
      const metrics = deriveMetrics(input);
      windows.push({
        id: e.id,
        digest: hash(input),
        compressed: gzipSync(JSON.stringify(input), { level: 3 }),
      });
      observations.push({
        id: e.id,
        pool: e.pool,
        mint: e.mint,
        name: e.name,
        t0: e.t0,
        usd: e.usd,
        signature: e.signature,
        source: e.source_id,
        severity: e.severity,
        rpc: e.rpc_status,
        association: e.association,
        subsequentShock: candidates.some(
          (s) =>
            s.mint === e.mint && s.t0 > e.t0 && sec(s.t0) <= sec(e.t0) + 86400,
        ),
        metrics,
      });
    }
    if (!observations.length) throw new Error("NO_QUALIFYING_EVENTS");
    let commit = process.env.RELEASE_SHA || process.env.VERCEL_GIT_COMMIT_SHA;
    try {
      commit ??= execFileSync("git", ["rev-parse", "HEAD"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
    } catch {
      commit = "unavailable";
    }
    const params = {
      method,
      cohort: cohort.id,
      criteria: cohort.criteria,
      start,
      asOf,
      horizons,
      minimumUsd: "5000",
      relativeMinimumUsd: "500",
      relativeThreshold: "20",
      primary: "earliest qualifying event per mint",
      matching:
        "same DEX/quote, pre-event age, volume, volatility and reserve where available",
      codeCommit: commit,
    };
    const inputs = { params, members, observations, excluded };
    const digest = hash(inputs);
    const result = {
      discovered: members.length,
      monitored: members.filter((m) => m.selected).length,
      qualifying: candidates.length,
      uniqueTokens: used.size,
      excluded: excluded.length,
      summary: summarize(observations),
      limits: [
        "Retrospective volume-ranked discovery may overrepresent survivors and active pools.",
        "Pool creation time and indexer coverage constrain available controls.",
        "Missing outcomes are excluded from each metric denominator.",
        "Price differences are observational. They do not establish causation.",
        "Threshold sensitivity and resampling intervals were not run.",
      ],
    };
    const stored = await first(
      "insert into study_runs(cohort,as_of,params,digest,inputs,result) values($1,$2,$3,$4,$5,$6) on conflict(digest) do nothing returning id",
      [cohort.id, asOf, params, digest, inputs, result],
    );
    if (!stored)
      return (
        await first("select id from study_runs where digest=$1", [digest])
      ).id as string;
    for (const o of observations)
      for (const m of o.metrics)
        await rows("insert into study_observations values($1,$2,$3,$4)", [
          stored.id,
          o.id,
          m.horizon,
          m,
        ]);
    for (const w of windows)
      await rows("insert into study_evidence_windows values($1,$2,$3,$4)", [
        stored.id,
        w.id,
        w.digest,
        w.compressed,
      ]);
    return stored.id as string;
  }, true);
}
export function buildReportDraft(
  study: {
    id: string;
    digest: string;
    params: Record<string, unknown>;
    as_of: string;
    result: ReturnType<typeof Object>;
    inputs: { observations: Observation[] };
  },
  intro = "",
) {
  const observations = study.inputs.observations;
  const example =
    observations.find(
      (o) =>
        o.rpc === "found_success" &&
        o.metrics.some((m) => m.peer.value !== null),
    ) ?? observations[0];
  return {
    schemaVersion: 1,
    templateVersion: 1,
    methodologyVersion: method,
    studyId: study.id,
    studyInputDigest: study.digest,
    asOf: study.as_of,
    generatedAt: study.as_of,
    title,
    intro,
    params: study.params,
    result: study.result,
    example: {
      id: example.id,
      name: example.name,
      signature: example.signature,
      t0: example.t0,
      usd: example.usd,
      rpc: example.rpc,
      association: example.association,
      source: example.source,
    },
    claims: [
      {
        classification: "observed",
        text: "CoinGecko recorded a removal in " + example.name + ".",
        usd: example.usd,
        t0: example.t0,
        sourceIds: [example.source],
      },
    ],
    attribution: "Powered by CoinGecko API",
    author: "AFTERSHOCK Research",
    selection:
      "Earliest retained event with a retrieved successful transaction and an eligible peer comparison, where available.",
  };
}
export async function draft(studyId: string) {
  const s = await first("select * from study_runs where id=$1", [studyId]);
  if (!s) throw new Error("STUDY_MISSING");
  const payload = buildReportDraft({
    id: s.id,
    digest: s.digest,
    params: s.params,
    as_of: s.as_of,
    result: s.result,
    inputs: s.inputs,
  });
  const slug = "anatomy-of-a-liquidity-shock-" + s.digest.slice(0, 10);
  return first(
    "insert into reports(slug,study,draft,draft_digest) values($1,$2,$3,$4) on conflict(slug) do update set draft=coalesce(reports.draft,excluded.draft),draft_digest=coalesce(reports.draft_digest,excluded.draft_digest) returning id,slug,draft_digest",
    [slug, s.id, payload, hash(payload)],
  );
}
export async function editDraft(id: string, expected: string, intro: string) {
  return transaction(async () => {
    const r = await first("select * from reports where id=$1 for update", [id]);
    if (!r?.draft || r.draft_digest !== expected)
      throw new Error("REVISION_CONFLICT");
    const next = { ...r.draft, intro };
    await rows("update reports set draft=$2,draft_digest=$3 where id=$1", [
      id,
      next,
      hash(next),
    ]);
    await rows("insert into audit_log(action,target) values('edit_draft',$1)", [
      id,
    ]);
    return hash(next);
  });
}
export async function publish(id: string, expected: string, reviewed: boolean) {
  if (!reviewed) throw new Error("REVIEW_REQUIRED");
  return transaction(async () => {
    const r = await first("select * from reports where id=$1 for update", [id]);
    if (!r?.draft || r.draft_digest !== expected || hash(r.draft) !== expected)
      throw new Error("REVISION_CONFLICT");
    const version = r.latest + 1;
    await rows(
      "insert into report_versions(report,version,payload,digest) values($1,$2,$3,$4)",
      [id, version, r.draft, expected],
    );
    await rows(
      "update reports set latest=$2,draft=null,draft_digest=null where id=$1",
      [id, version],
    );
    await rows("insert into audit_log(action,target) values('publish',$1)", [
      id + ":" + version,
    ]);
    return { slug: r.slug, version, digest: expected };
  });
}

/** Backfill archives for pre-archive studies only when every recomputed metric agrees. */
export async function archiveLegacyStudy(id: string) {
  return transaction(async () => {
    const s = await first(
      "select cohort,as_of,inputs,digest from study_runs where id=$1",
      [id],
    );
    if (!s || hash(s.inputs) !== s.digest) throw new Error("STUDY_DIGEST");
    for (const o of s.inputs.observations as Observation[]) {
      if (
        await first(
          "select 1 from study_evidence_windows where study=$1 and investigation=$2",
          [id, o.id],
        )
      )
        continue;
      const e = await eventById(o.id);
      const input = await captureInputs(
        { ...e, rpc_status: o.rpc, association: o.association },
        sec(s.as_of),
        s.cohort,
      );
      if (hash(deriveMetrics(input)) !== hash(o.metrics))
        throw new Error("ARCHIVE_SOURCE_CHANGED");
      await rows("insert into study_evidence_windows values($1,$2,$3,$4)", [
        id,
        o.id,
        hash(input),
        gzipSync(JSON.stringify(input), { level: 3 }),
      ]);
    }
  }, true);
}
export async function reproduceStudy(id: string) {
  const s = await first(
    "select digest,inputs,result from study_runs where id=$1",
    [id],
  );
  if (!s || hash(s.inputs) !== s.digest) throw new Error("STUDY_DIGEST");
  const observations: Observation[] = [];
  for (const o of s.inputs.observations as Observation[]) {
    const archive = await first(
      "select digest,compressed_inputs from study_evidence_windows where study=$1 and investigation=$2",
      [id, o.id],
    );
    if (!archive) throw new Error("ARCHIVE_UNAVAILABLE");
    const input = JSON.parse(
      gunzipSync(archive.compressed_inputs).toString("utf8"),
    ) as EventInputs;
    if (hash(input) !== archive.digest) throw new Error("ARCHIVE_DIGEST");
    const metrics = deriveMetrics(input);
    if (hash(metrics) !== hash(o.metrics))
      throw new Error("FROZEN_METRIC_MISMATCH");
    observations.push({ ...o, metrics });
  }
  if (hash(summarize(observations)) !== hash(s.result.summary))
    throw new Error("FROZEN_SUMMARY_MISMATCH");
  return {
    id,
    digest: s.digest,
    events: observations.length,
    horizonRecords: observations.reduce((n, o) => n + o.metrics.length, 0),
    reproduced: true,
  };
}
