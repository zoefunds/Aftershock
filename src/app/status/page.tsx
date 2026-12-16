import { queueHealth } from "@/server/workload";
import { status } from "@/server/read";
import { first } from "@/server/db";
import { Header, Stat, Panel, SourceFoot, Badge } from "@/components/ui";
import { stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "System status" };
export default async function Page() {
  const [s, queue] = await Promise.all([status(), queueHealth()]);
  const counts = await first(
    "select count(distinct dex)::int n from pools where active",
  );
  const run = await first(
    "select max(finished_at) at from job_runs where status='done'",
  );
  const evidence = await first<{
    successful: number;
    checked: number;
    changes: number;
    latest: string | null;
    eligible: number;
    oldest: string | null;
  }>(
    `with eligible as materialized (
      select e.pool,e.signature,min(e.t) t
      from liquidity_events e left join rpc_transactions r on r.signature=e.signature
      where e.signature is not null and (r.signature is null or
        (r.status not in ('found_success','found_failed','mismatch') and r.retrieved_at<now()-interval '1 day') or
        (r.status='found_success' and r.token_balances_checked_at is null))
      group by e.pool,e.signature
    ), backlog as (select count(*)::int eligible,min(t) oldest from eligible)
    select count(*) filter(where status='found_success')::int successful,
      count(*) filter(where status='found_success' and token_balances_checked_at is not null)::int checked,
      max(token_balances_checked_at) latest,
      (select count(*)::int from rpc_token_deltas) changes,
      backlog.eligible,backlog.oldest
    from rpc_transactions cross join backlog group by backlog.eligible,backlog.oldest`,
  );
  const scheduler = queue.scheduler;
  const historicalFailures = queue.failures.reduce((n, f) => n + f.count, 0);
  const labels: Record<string, string> = {
    snapshot: "Market snapshots",
    liquidity: "Direct liquidity events",
    discover: "Market discovery",
    market_trades: "Historical trades",
    peer_history: "Pool price windows",
    enrich: "Investigation updates",
    related_history: "Cross-pool replay histories",
    token_context: "Token and holder context",
    pool_history: "Weekly pool price histories",
    verify_event: "Transaction evidence checks",
    programs: "Solana program ownership",
    cleanup: "Storage maintenance",
    health: "Provider checks",
    study: "Research studies",
  };
  return (
    <>
      <Header eyebrow="Collection health" title="System status">
        Provider availability, collection cadence and observed coverage.
      </Header>
      {(s.freshness === "historical snapshot" ||
        s.freshness === "partial liquidity coverage") && (
        <Panel
          title={
            s.freshness === "historical snapshot"
              ? "Collection is behind schedule"
              : "Some liquidity windows are behind"
          }
          kicker="Data freshness"
          action={<Badge>{s.freshness}</Badge>}
        >
          <div className="content" role="status">
            <p>
              {s.liquidityCoverage.recent} of {s.liquidityCoverage.eligible}{" "}
              active pools with a verified direct-event endpoint have a
              completed liquidity window within two polling intervals. The
              newest completed window ended {stamp(s.liquidityCoverage.newest)}.
              Other pools may have older or missing direct-event coverage;
              current market conditions may differ.
            </p>
            {scheduler?.status === "storage_budget" && (
              <p className="sub">
                The last scheduled collection stopped at the storage limit.
                Collection resumes only after a scheduled run succeeds. Check
                the scheduler result below for confirmation.
              </p>
            )}
          </div>
        </Panel>
      )}
      <div className="stats">
        <Stat
          label="Monitoring"
          value={String(s.monitored)}
          hint="Active pools"
        />
        <Stat
          label="Ready to process"
          value={String(queue.groups.reduce((n, g) => n + g.due, 0))}
          hint={s.running + " tasks running now"}
        />
        <Stat
          label="Completed · last hour"
          value={String(queue.runs.completed)}
          hint="Successful task attempts"
        />
        <Stat
          label="Failed · last hour"
          value={String(queue.runs.failed)}
          hint="Failed attempts, including retries"
        />
      </div>
      <Panel
        title="Transaction evidence coverage"
        kicker="Finalized Solana receipts"
      >
        <div className="content">
          <div className="receipt-coverage">
            <div>
              <strong>
                {(evidence?.checked ?? 0).toLocaleString("en-US")} /{" "}
                {(evidence?.successful ?? 0).toLocaleString("en-US")}
              </strong>
              <span>Finalized receipts inspected</span>
            </div>
            <div>
              <strong>
                {(evidence?.changes ?? 0).toLocaleString("en-US")}
              </strong>
              <span>Nonzero account changes stored</span>
            </div>
            <div>
              <strong>
                {(evidence?.eligible ?? 0).toLocaleString("en-US")}
              </strong>
              <span>Event receipt pairs awaiting scheduling</span>
            </div>
            <div>
              <strong>{stamp(evidence?.latest)}</strong>
              <span>Most recent balance check</span>
            </div>
          </div>
          <progress
            className="receipt-progress"
            max={Math.max(1, evidence?.successful ?? 0)}
            value={evidence?.checked ?? 0}
            aria-label="Finalized receipts inspected for token-account balance changes"
          />
          <p className="sub">
            New observations and investigated events are checked first in
            bounded batches alongside older eligible events. The oldest eligible
            event in this stored sample is dated {stamp(evidence?.oldest)}.
            Eligible counts are distinct pool and signature pairs; they include
            events without a stored successful receipt and are not the number of
            queued jobs. An unchecked receipt has unknown balance evidence.
            Stored account changes do not by themselves prove a liquidity
            migration.
          </p>
        </div>
      </Panel>
      <Panel title="Collection queue" kicker="Worker activity">
        <div className="content">
          <p>
            {queue.budget.atLimit
              ? "The daily collection limit has been reached. Historical tasks stay queued until the UTC reset."
              : queue.budget.monitoringOnly
                ? "The worker has reserved the remaining daily credits for market snapshots and direct liquidity events. Historical tasks stay queued until the UTC reset."
                : "The worker collects current market data and processes historical research tasks in bounded batches."}
          </p>
          <p className="sub">
            Last hour · {queue.runs.arrivals} jobs created · {queue.runs.shared}{" "}
            completed through shared work · {queue.runs.deferred} quota
            deferrals.{" "}
            {queue.runs.metered > 0
              ? queue.runs.requests +
                " CoinGecko requests across " +
                queue.runs.metered +
                " metered attempts."
              : "Per-attempt request accounting begins with newly processed jobs."}
          </p>
          {queue.runs.p95_seconds != null && (
            <p className="sub">
              95% of individually completed attempts finished within{" "}
              {Number(queue.runs.p95_seconds).toFixed(2)} seconds in the last
              hour. Shared completions are counted separately.
            </p>
          )}
          <p className="sub">
            {queue.budget.used.toLocaleString("en-US")} provider requests
            counted today against a configured daily budget of{" "}
            {queue.budget.daily.toLocaleString("en-US")} · polling target{" "}
            {s.cadence} minutes.
          </p>
        </div>
        {queue.groups.length > 0 ? (
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Ready to process</th>
                  <th>Oldest due · UTC</th>
                </tr>
              </thead>
              <tbody>
                {queue.groups.map((g) => (
                  <tr key={g.kind}>
                    <td>{labels[g.kind] ?? g.kind}</td>
                    <td>{g.due}</td>
                    <td>{stamp(g.oldest)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="content">No tasks are due at this check.</p>
        )}
        <SourceFoot>
          Jobs represent collection or analysis tasks. Each pool can generate
          several tasks.
        </SourceFoot>
      </Panel>
      <Panel
        title="Terminal job history"
        action={<Badge>{historicalFailures} recorded</Badge>}
      >
        {queue.failures.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Reason</th>
                  <th>Jobs</th>
                  <th>Most recent · UTC</th>
                </tr>
              </thead>
              <tbody>
                {queue.failures.map((f) => (
                  <tr key={f.kind + f.code}>
                    <td>{labels[f.kind] ?? f.kind}</td>
                    <td>
                      {f.code === "CG_HTTP_400"
                        ? "CoinGecko rejected the request (HTTP 400)"
                        : f.code}
                    </td>
                    <td>{f.count}</td>
                    <td>{stamp(f.latest)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="content">No terminal job failures recorded.</p>
        )}
        <SourceFoot>
          Cumulative jobs that stopped retrying. Recent attempt counts above
          cover the last 60 minutes.
        </SourceFoot>
      </Panel>
      <Panel title="Provider status" action={<Badge>{s.freshness}</Badge>}>
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Source</th>
                <th>State</th>
                <th>Last attempt</th>
                <th>Last success</th>
              </tr>
            </thead>
            <tbody>
              {["coingecko", "solana_rpc"].map((name) => {
                const p = s.providers.find((x) => x.provider === name);
                return (
                  <tr key={name}>
                    <td>
                      {name === "coingecko"
                        ? "CoinGecko Pro"
                        : "Solana mainnet RPC"}
                    </td>
                    <td>
                      {p?.status ?? "Awaiting setup"} {p?.error_code}
                    </td>
                    <td>{stamp(p?.last_attempt)}</td>
                    <td>{stamp(p?.last_success)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <SourceFoot>Measured timestamps in UTC</SourceFoot>
      </Panel>
      <Panel title="Monitoring coverage">
        <div className="content">
          <dl className="meta-list">
            {[
              ["Monitored protocols", String(counts.n)],
              ["Last pool snapshot", stamp(s.last_snapshot)],
              [
                "Pools with a snapshot in the past hour",
                `${s.marketCoverage.fresh_snapshots} / ${s.marketCoverage.pools}`,
              ],
              [
                "Pools with seven-day price candles",
                `${s.marketCoverage.priced_pools} / ${s.marketCoverage.pools}`,
              ],
              [
                "Pools with a complete latest trade window",
                `${s.marketCoverage.complete_trade_pools} / ${s.marketCoverage.pools}`,
              ],
              [
                "Pools with a partial latest trade window",
                `${s.marketCoverage.partial_trade_pools} / ${s.marketCoverage.pools}`,
              ],
              [
                "Base mints with a holder observation",
                `${s.marketCoverage.checked_mints} / ${s.marketCoverage.mints}`,
              ],
              [
                "Base mints with a reported holder count",
                `${s.marketCoverage.counted_mints} / ${s.marketCoverage.mints}`,
              ],
              [
                "Direct-event pool coverage · recent / eligible",
                s.liquidityCoverage.eligible
                  ? `${s.liquidityCoverage.recent} / ${s.liquidityCoverage.eligible}`
                  : "No active pools with a verified endpoint",
              ],
              [
                "Pools with a completed direct-event window",
                `${s.liquidityCoverage.observed} / ${s.liquidityCoverage.eligible}`,
              ],
              [
                "Oldest completed direct-event window",
                stamp(s.liquidityCoverage.oldest),
              ],
              [
                "Newest completed direct-event window",
                stamp(s.liquidityCoverage.newest),
              ],
              ["Last successful job", stamp(run?.at)],
              [
                "Last scheduler invocation",
                scheduler
                  ? stamp(scheduler.started_at) + " · " + scheduler.status
                  : "Awaiting scheduled invocation",
              ],
              [
                "Tasks attempted in that invocation",
                String(scheduler?.processed ?? "—"),
              ],
              ["Methodology", s.method],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="sub">
            Denominators cover active monitored pools or distinct base mint
            addresses. A complete trade window may contain zero trades; a holder
            observation may omit the count. Missing coverage is not a zero
            market value. Price candles are closed observations from the
            preceding seven days.
          </p>
          {!s.configured && (
            <p className="notice">
              Live data not configured. The operator can configure the CoinGecko
              Analyst key and run the capability probe.
            </p>
          )}
        </div>
      </Panel>
    </>
  );
}
