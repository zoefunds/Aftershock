import { collectionBudget, siblingJobs, finishSharedJobs } from "./workload";
import { setTimeout as delay } from "node:timers/promises";
import { rows, first, limit } from "./db";
import { enqueue, lease, finish, deferBudget, type Kind } from "./queue";
import { cg, ProviderError, requestMeter, rpcEvidence } from "./provider";
import {
  discover,
  snapshot,
  pollLiquidity,
  scheduleLiquidity,
  storeCandles,
  sec,
  iso,
} from "./ingestion";
import { enrich } from "./investigation";
import { runStudy } from "./study";
import { tokenContext, sampleTrades } from "./market-history";
import { nextHistoryBatch, collectPoolHistory } from "./pool-history";
import { scheduleRelatedHistory } from "./cross-replay";
import { verifyPoolPrograms } from "./programs";
import { ensureStorageHeadroom, STORAGE_HARD_LIMIT } from "./storage";
export function minutePause(now: number, end: number) {
  const pause = (Math.floor(now / 60000) + 1) * 60000 + 1000 - now;
  return now + pause + 5000 < end ? pause : null;
}
const bucket = (minutes: number) =>
  new Date(
    Math.floor(Date.now() / (minutes * 60000)) * minutes * 60000,
  ).toISOString();
export async function schedule() {
  if (!process.env.COINGECKO_API_KEY) return;
  await enqueue("health", "health:" + bucket(120), {}, 0);
  const budget = await collectionBudget();
  await enqueue("cleanup", "cleanup:" + bucket(1440), {}, 1);
  if (budget.atLimit) return;
  if (!budget.monitoringOnly) {
    const d = bucket(limit("DISCOVERY_INTERVAL_MIN", 60, 15, 1440));
    await enqueue("discover", "discover:" + d, { asOf: d }, 2);
  }
  const s = bucket(limit("SNAPSHOT_INTERVAL_MIN", 5, 1, 1440));
  await enqueue("snapshot", "snapshot:" + s, {}, 2);
  await scheduleEventEvidence();
  const active = await rows(
    "select p.address,p.mint,d.direct_events,exists(select 1 from jobs j where j.kind='peer_history' and j.status in ('queued','running') and j.payload ? 'pool' and j.payload->>'pool'=p.address and j.payload->>'mint'=p.mint) pending_price,exists(select 1 from jobs j where j.kind='market_trades' and j.status in ('queued','running') and j.payload ? 'pool' and j.payload->>'pool'=p.address) pending_trades from pools p left join protocols d on d.id=p.dex where p.active order by p.address",
  );
  for (const p of active.filter((p) => p.direct_events))
    await scheduleLiquidity(p.address, new Date().toISOString());
  if (budget.monitoringOnly) return;
  const end = sec(bucket(60));
  for (const p of await nextHistoryBatch(12))
    await enqueue(
      "pool_history",
      "pool-week:" + p.address + ":" + bucket(60),
      { pool: p.address, mint: p.mint },
      4,
    );
  await enqueue("programs", "owners:" + bucket(60), {}, 4);
  for (const p of active) {
    await enqueue(
      "token_context",
      "token:" + p.mint + ":" + bucket(1440),
      { mint: p.mint },
      7,
    );
    if (!p.pending_trades)
      await enqueue(
        "market_trades",
        "trades:" + p.address + ":" + end,
        { pool: p.address, hi: String(end) },
        7,
      );

    if (!p.pending_price)
      await enqueue(
        "peer_history",
        "history:" + p.address + ":" + end,
        {
          pool: p.address,
          mint: p.mint,
          lo: String(end - 4200),
          hi: String(end),
        },
        6,
      );
  }
}
/** Verify a bounded set of direct CoinGecko observations beyond selected investigations. */
export async function scheduleEventEvidence(max = 16) {
  const day = bucket(1440);
  const recentSlots = Math.ceil(max / 2);
  const backfillSlots = Math.floor(max / 2);
  const events = await rows<{ pool: string; signature: string }>(
    `with candidates as (select e.pool,e.signature,max(e.t) latest,bool_or(i.id is not null) investigated
     from liquidity_events e left join rpc_transactions r on r.signature=e.signature
     left join investigations i on i.pool=e.pool and i.provider_id=e.provider_id
     where e.signature is not null and (r.signature is null or
       (r.status not in ('found_success','found_failed','mismatch') and r.retrieved_at<now()-interval '1 day') or
       (r.status='found_success' and r.token_balances_checked_at is null))
       and not exists(select 1 from jobs j where j.key='verify-event:' || e.pool || ':' || e.signature || ':' || $2)
     group by e.pool,e.signature),
     ranked as (select pool,signature,
       row_number() over(order by investigated desc,latest desc,pool,signature) recent_rank,
       row_number() over(order by latest,pool,signature) backfill_rank
       from candidates)
     select pool,signature from ranked
     order by case when recent_rank<=$3 then 0 when backfill_rank<=$4 then 1 else 2 end,
       case when recent_rank<=$3 then recent_rank when backfill_rank<=$4 then backfill_rank else recent_rank end,
       pool,signature limit $1`,
    [max, day, recentSlots, backfillSlots],
  );
  for (const e of events)
    await enqueue(
      "verify_event",
      `verify-event:${e.pool}:${e.signature}:${day}`,
      { pool: e.pool, signature: e.signature },
      6,
    );
  return events.length;
}
export async function workOne(kinds?: Kind[], cachedRelatedOnly = false) {
  const j = await lease(kinds, cachedRelatedOnly);
  if (!j) return null;
  const heartbeat = setInterval(() => {
    void rows(
      "update jobs set lease_until=now()+interval '3 minutes' where id=$1 and lease_token=$2 and lease_until>now()",
      [j.id, j.lease_token],
    ).catch(() => {});
  }, 45000);
  const meter = { coingecko: 0 };
  return requestMeter.run(meter, async () => {
    try {
      let counts: object = {};
      switch (j.kind) {
        case "token_context":
          await tokenContext(j.payload.mint);
          break;
        case "market_trades":
          await sampleTrades(j.payload.pool, Number(j.payload.hi));
          break;
        case "programs":
          await verifyPoolPrograms();
          break;
        case "verify_event": {
          const receipt = await rpcEvidence(
            j.payload.signature,
            j.payload.pool,
            true,
          );
          counts = {
            rpcStatus: receipt.status,
            poolAssociation: receipt.association,
          };
          break;
        }
        case "discover":
          counts = await discover(j.payload.asOf || bucket(60));
          break;
        case "related_history": {
          const peers = await siblingJobs(j),
            windows = [j, ...peers].map((job) => ({
              t0: Number(job.payload.t0),
              hi: Number(job.payload.hi),
            }));
          await scheduleRelatedHistory(
            j.payload.pool,
            j.payload.mint,
            windows,
            cachedRelatedOnly,
          );
          counts = {
            shared: await finishSharedJobs(
              peers.map((p) => p.id),
              j.id,
            ),
          };
          break;
        }
        case "pool_history":
          await collectPoolHistory(j.payload.pool, j.payload.mint);
          break;
        case "peer_history": {
          const peers = await siblingJobs(j),
            windows = [j, ...peers];
          const lo = Math.min(...windows.map((w) => Number(w.payload.lo))),
            hi = Math.max(...windows.map((w) => Number(w.payload.hi)));
          await storeCandles(j.payload.pool, j.payload.mint, lo, hi);
          counts = {
            shared: await finishSharedJobs(
              peers.map((p) => p.id),
              j.id,
            ),
          };
          break;
        }
        case "snapshot":
          counts = await snapshot();
          break;
        case "liquidity":
          counts = await pollLiquidity(j.payload);
          break;
        case "enrich":
          counts = await enrich(j.payload.id);
          break;
        case "study":
          counts = {
            id: await runStudy(
              j.payload.cohort,
              j.payload.asOf,
              j.payload.from,
            ),
          };
          break;
        case "health":
          await cg.usage();
          break;
        case "cleanup":
          await rows(
            "delete from market_response_archive where expires_at<now()",
          );
          await rows("delete from trades where t<$1", [
            iso(
              Math.floor(Date.now() / 1000) -
                limit("DATA_RETENTION_DAYS", 30, 1, 365) * 86400,
            ),
          ]);
          await rows(
            "delete from rate_limits where window_at<now()-interval '32 days'",
          );
          await rows("delete from admin_sessions where expires_at<now()");
          break;
      }
      counts = { ...counts, coingeckoRequests: meter.coingecko };
      await finish(j, null, counts);
      return { id: j.id, kind: j.kind, status: "done", counts };
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      const sqlState =
        e &&
        typeof e === "object" &&
        "code" in e &&
        typeof e.code === "string" &&
        /^[0-9A-Z]{5}$/.test(e.code)
          ? e.code
          : null;
      const code = /^[A-Z_0-9]{2,80}$/.test(msg)
        ? msg
        : sqlState
          ? "DB_" + sqlState
          : "JOB_FAILED";
      if (code === "RATE_LIMIT" || code === "CREDIT_BUDGET") {
        const budget = await collectionBudget();
        const window =
          budget.atLimit || code === "CREDIT_BUDGET" ? 86400000 : 60000;
        const retryAfterMs = e instanceof ProviderError ? e.retryAfterMs : null;
        const resume = new Date(
          Math.max(
            (Math.floor(Date.now() / window) + 1) * window + 1000,
            Date.now() + (retryAfterMs ?? 0),
          ),
        );
        await deferBudget(j, code, resume, meter.coingecko);
        return {
          id: j.id,
          kind: j.kind,
          status: "deferred",
          code,
          retryAfterMs,
        };
      }
      await finish(
        j,
        code,
        { coingeckoRequests: meter.coingecko },
        e instanceof ProviderError && !e.retryable,
      );
      return { id: j.id, kind: j.kind, status: "attempt_failed", code };
    } finally {
      clearInterval(heartbeat);
    }
  });
}

/** Run inside the scheduler's invocation. Unfinished jobs remain durable for later runs. */
export async function scheduledBatch(maxSeconds = 170) {
  const run = await first(
    "insert into scheduler_runs default values returning id",
  );
  const end = Date.now() + maxSeconds * 1000;
  let processed = 0;
  try {
    const storage = await ensureStorageHeadroom();
    if (storage.bytes > STORAGE_HARD_LIMIT) {
      await rows(
        "update scheduler_runs set status='storage_budget',finished_at=now() where id=$1",
        [run.id],
      );
      return { id: run.id, processed, status: "storage_budget" };
    }
    await schedule();
    // Reserve four of twelve turns for current monitoring and split the rest
    // across due maturation and historical evidence. A large cohort must not
    // starve the final event horizons needed by published investigations.
    const marketTurns: Kind[] = [
      "enrich",
      "verify_event",
      "market_trades",
      "enrich",
      "peer_history",
      "token_context",
      "enrich",
      "pool_history",
    ];
    let mode = await collectionBudget();
    while (Date.now() < end && processed < 160) {
      if (processed && processed % 6 === 0) mode = await collectionBudget();
      const kind =
        processed % 12 < 4 ? undefined : marketTurns[(processed % 12) - 4];
      const r = mode.monitoringOnly
        ? (await workOne(
            mode.atLimit
              ? ["cleanup", "programs"]
              : [
                  "health",
                  "snapshot",
                  "liquidity",
                  "cleanup",
                  "programs",
                  "verify_event",
                ],
          )) || (await workOne(["related_history"], true))
        : (kind && (await workOne([kind]))) || (await workOne());
      if (!r) break;
      processed++;
      if (r.code === "CREDIT_BUDGET") break;
      if (r.code === "RATE_LIMIT") {
        const pause = minutePause(Date.now(), end);
        const wait = Math.max(pause ?? 0, r.retryAfterMs ?? 0);
        if (pause === null || Date.now() + wait + 5000 >= end) break;
        await delay(wait);
        mode = await collectionBudget();
      }
    }
    await rows(
      "update scheduler_runs set status='done',processed=$2,finished_at=now() where id=$1",
      [run.id, processed],
    );
    return { id: run.id, processed, status: "done" };
  } catch (e) {
    await rows(
      "update scheduler_runs set status='failed',processed=$2,finished_at=now() where id=$1",
      [run.id, processed],
    );
    throw e;
  }
}
