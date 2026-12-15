# Operations

## Deployment and budget
Production uses Vercel Hobby, a Neon Free Marketplace database and Vercel Schedules. The project uses the static `collect-markets` schedule in `vercel.json`. It sends an authenticated POST to `/api/internal/tick` every 15 minutes with a 15-minute jitter window. The hosting profile uses 40 active pools, 15-minute snapshot and liquidity polling targets, hourly discovery and hourly peer candle windows. Actual collection can lag when the scheduler, credits, provider or database are constrained.

Hosted application guards are 100 CoinGecko requests/minute, 12,000/day as of 13 December 2026, and 180,000/month. The daily ceiling was raised from 6,500 after a verified backlog of due event-maturation jobs; the authenticated Analyst usage response showed 488,391 of 500,000 monthly credits remaining at that decision. Daily noncritical scheduling pauses at 80% of the configured daily allowance (9,600 requests at the current setting). Transactional quota reservations stop requests at 95% of the daily/monthly budget (11,400 daily at the current setting). The monthly app ceiling remains below the key entitlement. Actual provider limits are also read from the key endpoint. Reserves count attempts conservatively. Watch the live queue and usage; lower the daily ceiling if the backlog drains or monthly headroom narrows. The hosted batch pauses at 800 MB of database storage to leave headroom. Neon Free currently includes 1 GB storage, 100 CU-hours and 5 GB transfer per project per month. The Vercel Hobby schedule allowance is 5,000 invocations per billing period across the team. Read services can suspend when free allowances are exhausted. Check provider dashboards before changing cadence or pool limits.

The scheduled worker reserves current market turns, then alternates maturation and historical evidence. When it reaches the configured minute ceiling, the rate limiter defers the attempted job. The worker waits for the next minute only if its invocation deadline has enough headroom; the daily or monthly credit limit still ends the batch. A successful schedule invocation is not proof that the due queue is draining. Compare due jobs, completed attempts, credit use and freshness on successive cycles.

At 650 MB of physical database size, the worker deletes only expired, time-limited provider response archives and vacuums that table before measuring storage again. At 800 MB after cleanup, it stops ingestion to preserve room below the Neon Free limit. Source records, unexpired archives, normalized observations and frozen research are retained. If `storage_budget` persists, inspect relation sizes and archive expiry before changing limits. The 15 December recovery record is in the [release audit](../AUDIT_REPORT.md).

[Vercel Schedules limits](https://vercel.com/docs/schedules/limits) · [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Neon Free](https://neon.com/pricing)

## Release
1. Connect the repository or link the local checkout to the Vercel project. Select the Hobby team. Connect a dedicated Neon **Free** database. Keep production separate from test and preview.
2. Set the production variables in the dashboard or pipe values privately to `vercel env add NAME production`. Use the pooled DATABASE_URL for reads and the direct URL for migrations. Put the canonical public HTTPS origin in APP_URL. Generate fresh CRON_SECRET and SESSION_SECRET and an operator password hash. Keep the provider key in server settings.
3. Apply migrations from the release environment before deploying. The migration runner locks concurrent releases and checks applied-file digests. For an initial move of existing collected research, restore a private consistent snapshot into an empty target and verify row counts, version SHA-256 and readiness. Do not run a destructive restore against an existing research database.
4. Run the release gates in the README, deploy using `vercel deploy --prod`, and open the event and report from a fresh browser session. Verify the canonical report URL, readiness endpoint, operator origin checks and mobile navigation.
5. Check `vercel schedules list` and `vercel schedules executions list collect-markets` with a Schedules-capable CLI. Compare dispatch history with stored `scheduler_runs`, completed job attempts and data timestamps. A configured schedule alone does not prove successful collection. The public status page displays the most recent observed batch.

## Operator commands
`pnpm probe` and `pnpm test:live` make real upstream requests. `pnpm bootstrap` establishes a deterministic cohort, backfills both liquidity directions and prepares control candles. `pnpm worker` is the alternative continuous Node process for local/self-hosted use. `pnpm tick` enqueues due work and attempts one job. A database lease and idempotency key protect overlapping workers. Shutdown stops new leases and lets bounded work finish. Expired leases can be reclaimed. Terminal retries preserve the prior attempt history.

Use `/admin` to queue work, run a study, inspect completed studies, create drafts and edit the editorial introduction. Preview the exact report, verify inputs and limits, then explicitly confirm publication. A correction creates a new numbered revision. Public readers can always address an exact version. For CLI publication use **pnpm run publish** to select the project script. The package manager also has a built-in publish command.

## Incident runbook

| Symptom | Inspect and recover |
| --- | --- |
| 401 or 403 from CoinGecko | Check the issuer entitlement privately, rotate the key in hosting, redeploy, run a small probe and retry failed jobs. The hackathon grant ends 31 Dec 2026. Renewal needs a valid entitlement. Keep historical report dates visible during interruptions. |
| HTTP 429 or credit budget | Inspect key usage and app counters. Let the active quota window reset, reduce the monitored universe or slow polling. Retry transient work through the queue. |
| Schema drift or unsupported endpoint | Inspect the sanitized endpoint code. Check current official docs and a private bounded response. Update Zod and synthetic contract tests. Revalidate before resuming. |
| RPC unavailable, archive gap or mismatch | Check status and the source signature. Configure a trusted mainnet archive RPC if available, then enqueue event enrichment. Keep unavailable or mismatch status until independently observed. |
| Stale data or stopped scheduler | Inspect execution history and scheduler_runs, queue leases and failed reasons. Verify the bearer secret and deployment origin. Run one authorized tick to diagnose, then verify two automatic cycles. |
| Database or free allowance exhausted | Review Neon compute, storage and transfer. Suspend the schedule, retain immutable research and restore service within the free plan. Avoid raising paid allowances automatically. |
| Failed migration | Inspect the failing transaction. Applied migrations remain checksummed. Fix an unapplied migration or add a forward repair. Retest against a separate restored database. |
| Incorrect report | Create a correction draft, describe the correction, review and publish a new revision. Preserve prior digest and permalink. |
| App regression | Promote the verified previous Vercel deployment. Check schema compatibility and run readiness/replay/report checks. Forward-fix schema changes when rollback would destroy evidence. |

## Backup and restore
Keep encrypted, access-controlled PostgreSQL custom-format backups outside the public repository. Use a private connection configured through the environment. `pg_dump --format=custom --no-owner --no-acl --file=aftershock.dump` uses libpq connection settings. Restore to a **new empty staging database** with `pg_restore --single-transaction --exit-on-error --no-owner --no-acl --dbname=STAGING_DB aftershock.dump`. Verify row counts, migrations, immutable revision digests and frozen study reproduction before switching the application's database URL. Stored operator sessions can be excluded. A local dump is never a substitute for verifying a restore.

## Stop and rotate
Disable the schedule in the Vercel dashboard and stop any independent Node worker before maintenance. Regenerate SESSION_SECRET to invalidate existing sessions. Replace CRON_SECRET in project settings and redeploy the protected scheduler endpoint together with its scheduled configuration. Restore monitoring only after a successful probe and actual observed refresh.

[API terms](https://www.coingecko.com/en/api_terms) · [Vercel schedule handlers](https://vercel.com/docs/schedules/handle-runs)

## Reading queue health

The public status page separates successful and failed task attempts in the last hour from the cumulative number of jobs that stopped retrying. Ready tasks include historical event updates, related-pool discovery and candle collection. The oldest due timestamp for each class exposes lag. A scheduler invocation can finish successfully with work still queued.

At 80% of the configured UTC daily allowance, scheduled collection reserves the remaining headroom for current snapshots and direct events. Historical reads resume after the reset. Already-cached related-market lookups can progress during this period. At the 95% daily stop, maintenance and cached replay preparation can continue. Budget deferrals preserve the job’s retry allowance. The worker shares overlapping candle windows for the same pool and mint and records which requests each batch satisfied. Market sampling avoids stacking new hourly windows for the same pool while a previous sample is queued. Missing intervals remain visible in analytical coverage.

## Recovery rehearsal

The master audit backed up the production public schema with a private PostgreSQL custom-format archive. Managed Neon dumps can contain column storage options unknown to upstream PostgreSQL (e.g. `pg_attver`). For a portable rehearsal, initialize an isolated database with the repository migrations through the archive’s schema version, restore its table data and sequences there, then apply pending migrations. Compare report and market-study digests as well as counts of source observations. Keep dumps outside source control and deployment artifacts. [Release gates](../RELEASE_CHECKLIST.md)

Beginning with the integrity release, durable job attempts record CoinGecko HTTP request counts, including retries and failure paths. Earlier attempts have no such counter. Shared sibling completions reuse the parent’s reads and appear separately. Four of each twelve full-budget worker turns first use normal job priority, including current monitoring. The eight remaining turns give specific enrichment classes an opportunity and fall back to normal priority when empty. Existing budget guards continue to limit historical work. Older partial candle windows can be checked again after a 24-hour cooldown.

Run the CLMM sample checker with one to eight pool addresses and operator-side credentials. A complete check uses one authorized CoinGecko batch and two finalized RPC reads. New upstream observations can change marks, addresses and account balances. Before applying migrations 014 or 015 to an existing database, retain a restricted backup, replay the upgrade on an isolated restored schema and compare event counts and publication digests. [Database audit](../AUDIT_REPORT.md)
