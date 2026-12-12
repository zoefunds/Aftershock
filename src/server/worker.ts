import { rows, first, limit } from "./db";
import { enqueue, lease, finish, type Kind } from "./queue";
import { cg, ProviderError } from "./provider";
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
const bucket = (minutes: number) =>
  new Date(
    Math.floor(Date.now() / (minutes * 60000)) * minutes * 60000,
  ).toISOString();
export async function schedule() {
  if (!process.env.COINGECKO_API_KEY) return;
  await enqueue("health", "health:" + bucket(120), {}, 0);
  const usage = await first(
    "select count from rate_limits where scope='cg-day' and window_at=date_trunc('day',now(),'UTC')",
  );
  if (
    (usage?.count ?? 0) >=
    0.8 * limit("CG_DAILY_CREDIT_BUDGET", 10000, 10, 100000)
  )
    return;
  const d = bucket(limit("DISCOVERY_INTERVAL_MIN", 60, 15, 1440));
  await enqueue("discover", "discover:" + d, { asOf: d }, 2);
  const s = bucket(limit("SNAPSHOT_INTERVAL_MIN", 5, 1, 1440));
  await enqueue("snapshot", "snapshot:" + s, {}, 2);
  const active = await rows(
    "select p.address,p.mint,d.direct_events from pools p left join protocols d on d.id=p.dex where p.active order by p.address",
  );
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
    await enqueue(
      "market_trades",
      "trades:" + p.address + ":" + end,
      { pool: p.address, hi: String(end) },
      7,
    );
    if (p.direct_events)
      await scheduleLiquidity(p.address, new Date().toISOString());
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
  await enqueue("cleanup", "cleanup:" + bucket(1440), {}, 9);
}
export async function workOne(kinds?: Kind[]) {
  const j = await lease(kinds);
  if (!j) return null;
  const heartbeat = setInterval(() => {
    void rows(
      "update jobs set lease_until=now()+interval '3 minutes' where id=$1 and lease_token=$2 and lease_until>now()",
      [j.id, j.lease_token],
    ).catch(() => {});
  }, 45000);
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
      case "discover":
        counts = await discover(j.payload.asOf || bucket(60));
        break;
      case "related_history":
        await scheduleRelatedHistory(
          j.payload.pool,
          j.payload.mint,
          Number(j.payload.t0),
          Number(j.payload.hi),
        );
        break;
      case "pool_history":
        await collectPoolHistory(j.payload.pool, j.payload.mint);
        break;
      case "peer_history":
        await storeCandles(
          j.payload.pool,
          j.payload.mint,
          Number(j.payload.lo),
          Number(j.payload.hi),
        );
        break;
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
          id: await runStudy(j.payload.cohort, j.payload.asOf, j.payload.from),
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
    await finish(j, null, counts);
    return { id: j.id, kind: j.kind, status: "done", counts };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    const code = /^[A-Z_0-9]{2,80}$/.test(msg) ? msg : "JOB_FAILED";
    await finish(j, code, {}, e instanceof ProviderError && !e.retryable);
    return { id: j.id, kind: j.kind, status: "attempt_failed", code };
  } finally {
    clearInterval(heartbeat);
  }
}

/** Run inside the scheduler's invocation. Unfinished jobs remain durable for later runs. */
export async function scheduledBatch(maxSeconds = 170) {
  const run = await first(
    "insert into scheduler_runs default values returning id",
  );
  const end = Date.now() + maxSeconds * 1000;
  let processed = 0;
  try {
    const size = await first(
      "select pg_database_size(current_database()) bytes",
    );
    if (Number(size.bytes) > 800_000_000) {
      await rows(
        "update scheduler_runs set status='storage_budget',finished_at=now() where id=$1",
        [run.id],
      );
      return { id: run.id, processed, status: "storage_budget" };
    }
    await schedule();
    // Give market collections a turn even during bursts of event enrichment.
    const marketTurns: Kind[] = [
      "market_trades",
      "token_context",
      "pool_history",
      "market_trades",
      "token_context",
      "programs",
    ];
    while (Date.now() < end && processed < 160) {
      const kind = marketTurns[processed % 12];
      const r = (kind && (await workOne([kind]))) || (await workOne());
      if (!r) break;
      processed++;
      if (r.code === "RATE_LIMIT" || r.code === "CREDIT_BUDGET") break;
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
