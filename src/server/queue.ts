import { randomUUID } from "node:crypto";
import { rows, first, transaction, limit } from "./db";
export type Kind =
  | "discover"
  | "token_context"
  | "market_trades"
  | "programs"
  | "pool_history"
  | "peer_history"
  | "related_history"
  | "snapshot"
  | "liquidity"
  | "enrich"
  | "verify_event"
  | "study"
  | "health"
  | "cleanup";
export type Job = {
  id: string;
  key: string;
  kind: Kind;
  payload: Record<string, string>;
  attempts: number;
  retry_base: number;
  lease_token: string;
};
export async function enqueue(
  kind: Kind,
  key: string,
  payload: Record<string, string> = {},
  priority = 5,
  after = new Date(),
) {
  return first(
    "insert into jobs(kind,key,payload,priority,run_after) values($1,$2,$3,$4,$5) on conflict(key) do update set key=excluded.key returning id,status",
    [kind, key, payload, priority, after],
  );
}
export async function lease(
  kinds?: Kind[],
  cachedRelatedOnly = false,
): Promise<Job | undefined> {
  return transaction(async () => {
    const max = limit("MAX_JOB_ATTEMPTS", 5, 1, 12);
    await rows(
      "update jobs set status='failed',error_code='LEASE_EXHAUSTED',lease_token=null where status='running' and lease_until<=now() and attempts-retry_base>=$1",
      [max],
    );
    const j = await first<Job>(
      "with next as (select id from jobs where ((status='queued' and run_after<=now()) or (status='running' and lease_until<=now())) and attempts-retry_base<$2 and ($3::text[] is null or kind=any($3)) and (not $4::boolean or (kind='related_history' and exists(select 1 from token_pool_checks c where c.mint=jobs.payload->>'mint' and c.checked_at>now()-interval '24 hours'))) order by priority,run_after,id limit 1 for update skip locked) update jobs j set status='running',attempts=attempts+1,lease_token=$1,lease_until=now()+interval '3 minutes',updated_at=now() from next where j.id=next.id returning j.*",
      [randomUUID(), max, kinds ?? null, cachedRelatedOnly],
    );
    if (j) {
      await rows(
        "update job_runs set status='expired',finished_at=now() where job=$1 and status='running'",
        [j.id],
      );
      await rows(
        "insert into job_runs(job,attempt,status) values($1,$2,'running')",
        [j.id, j.attempts],
      );
    }
    return j;
  });
}
export async function finish(
  j: Job,
  code: string | null,
  counts: object = {},
  permanent = false,
) {
  await transaction(async () => {
    const done = await first(
      "update jobs set status=$3,error_code=$4,run_after=now()+$5*interval '1 second',lease_token=null,lease_until=null,updated_at=now() where id=$1 and lease_token=$2 and lease_until>now() returning id",
      [
        j.id,
        j.lease_token,
        code
          ? permanent ||
            j.attempts - j.retry_base >= limit("MAX_JOB_ATTEMPTS", 5, 1, 12)
            ? "failed"
            : "queued"
          : "done",
        code,
        Math.min(3600, 30 * 2 ** j.attempts) + Math.random() * 10,
      ],
    );
    if (!done) throw new Error("LEASE_LOST");
    await rows(
      "update job_runs set finished_at=now(),status=$3,counts=$4 where job=$1 and attempt=$2",
      [j.id, j.attempts, code ? "failed" : "done", counts],
    );
  });
}

export async function deferBudget(
  j: Job,
  code: string,
  until: Date,
  coingeckoRequests = 0,
) {
  await transaction(async () => {
    const owned = await first(
      `update jobs set status='queued',error_code=$3,run_after=$4,retry_base=retry_base+1,
      lease_token=null,lease_until=null,updated_at=now() where id=$1 and lease_token=$2 and lease_until>now() returning id`,
      [j.id, j.lease_token, code, until],
    );
    if (!owned) throw new Error("LEASE_LOST");
    await rows(
      "update job_runs set status='deferred',finished_at=now(),counts=$3 where job=$1 and attempt=$2",
      [
        j.id,
        j.attempts,
        { reason: code, resume: until.toISOString(), coingeckoRequests },
      ],
    );
  });
}
