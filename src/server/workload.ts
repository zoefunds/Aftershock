import { first, rows, limit } from "./db";
import type { Job } from "./queue";

export async function collectionBudget() {
  const daily = limit("CG_DAILY_CREDIT_BUDGET", 10000, 10, 100000);
  const row = await first(
    "select count from rate_limits where scope='cg-day' and window_at=date_trunc('day',now(),'UTC')",
  );
  const used = Number(row?.count ?? 0);
  return {
    used,
    daily,
    monitoringOnly: used >= Math.floor(daily * 0.8),
    atLimit: used >= Math.floor(daily * 0.95),
  };
}
export function siblingJobs(j: Job) {
  const sameWindow = j.kind === "peer_history" ? "lo" : "t0";
  const span = j.kind === "peer_history" ? 43200 : 1800;
  return rows<{ id: string; payload: Record<string, string> }>(
    `select id,payload from jobs where id<>$1 and kind=$2 and status='queued' and run_after<=now()
    and payload ? 'pool' and payload->>'pool'=$3 and payload->>'mint'=$4
    and abs((payload->>$5)::bigint-$6::bigint)<=$7 and abs((payload->>'hi')::bigint-$8::bigint)<=43200
    order by run_after,id limit 64`,
    [
      j.id,
      j.kind,
      j.payload.pool,
      j.payload.mint,
      sameWindow,
      j.payload[sameWindow],
      span,
      j.payload.hi,
    ],
  );
}
// Call inside the transaction which has already durably satisfied these requests.
export async function finishSharedJobs(ids: string[], parent: string) {
  if (!ids.length) return 0;
  const r = await first(
    `with completed as(update jobs set status='done',error_code=null,attempts=attempts+1,updated_at=now() where id=any($1::uuid[]) and status='queued' and run_after<=now() returning id,attempts),
    logged as(insert into job_runs(job,attempt,status,started_at,finished_at,counts) select id,attempts,'done',now(),now(),jsonb_build_object('shared_job',$2::text) from completed returning job)
    select count(*)::int n from logged`,
    [ids, parent],
  );
  return r.n as number;
}
export async function queueHealth() {
  const [groups, failures, runs, budget, cadence] = await Promise.all([
    rows<{ kind: string; due: number; oldest: string }>(
      `select kind,count(*)::int due,min(run_after) oldest from jobs where status='queued' and run_after<=now() group by kind order by due desc,kind`,
    ),
    rows<{ kind: string; code: string; count: number; latest: string }>(
      `select j.kind,case
        when j.error_code='CG_HTTP_400' and j.kind='liquidity' and not (j.payload?'cursor') and d.direct_events=false then 'CG_HTTP_400 · undocumented venue'
        when j.error_code='JOB_FAILED' and j.kind='liquidity' and
          (case when j.payload->>'lo' ~ '^[0-9]+$' then (j.payload->>'lo')::numeric end) >
          (case when j.payload->>'hi' ~ '^[0-9]+$' then (j.payload->>'hi')::numeric end)
          then 'JOB_FAILED · obsolete cutoff'
        else coalesce(j.error_code,'UNKNOWN') end code,
        count(*)::int count,max(j.updated_at) latest
        from jobs j left join pools p on p.address=j.payload->>'pool'
        left join protocols d on d.id=p.dex where j.status='failed'
        group by j.kind,2 order by latest desc`,
    ),
    first(
      `select count(*) filter(where status='done')::int completed,count(*) filter(where status='failed')::int failed,count(*) filter(where status='deferred')::int deferred,count(*) filter(where counts ? 'coingeckoRequests')::int metered,percentile_cont(0.95) within group(order by extract(epoch from finished_at-started_at)) filter(where status='done' and not coalesce(counts ? 'shared_job',false)) p95_seconds,sum((counts->>'coingeckoRequests')::int) requests,count(*) filter(where counts ? 'shared_job')::int shared, (select count(*)::int from jobs where created_at>=now()-interval '1 hour') arrivals,round(avg(extract(epoch from finished_at-started_at)) filter(where status='done'),2) mean_seconds from job_runs where finished_at>=now()-interval '1 hour'`,
    ),
    collectionBudget(),
    first(
      `select started_at,finished_at,processed,status from scheduler_runs order by started_at desc limit 1`,
    ),
  ]);
  return { groups, failures, runs, budget, scheduler: cadence };
}
