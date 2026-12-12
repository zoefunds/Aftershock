import { status } from "@/server/read";
import { first } from "@/server/db";
import { Header, Stat, Panel, SourceFoot, Badge } from "@/components/ui";
import { stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "System status" };
export default async function Page() {
  const s = await status();
  const counts = await first(
    "select count(distinct dex)::int n from pools where active",
  );
  const run = await first(
    "select max(finished_at) at from job_runs where status='done'",
  );
  const scheduler = await first(
    "select started_at,finished_at,processed,status from scheduler_runs order by started_at desc limit 1",
  );
  return (
    <>
      <Header eyebrow="Collection health" title="System status">
        Provider availability, collection cadence and observed coverage.
      </Header>
      <div className="stats">
        <Stat
          label="Monitoring"
          value={String(s.monitored)}
          hint="Active pools"
        />
        <Stat
          label="Liquidity polling"
          value={s.cadence + " min"}
          hint="Configured interval"
        />
        <Stat
          label="Queue"
          value={String(s.due)}
          hint={s.running + " currently running"}
        />
        <Stat
          label="Failed jobs"
          value={String(s.failed)}
          hint="Terminal attempts"
        />
      </div>
      <Panel title="Provider status" action={<Badge>{s.freshness}</Badge>}>
        <div className="table-scroll">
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
              ["Last completed liquidity window", stamp(s.asOf)],
              ["Last successful job", stamp(run?.at)],
              [
                "Last scheduler invocation",
                scheduler
                  ? stamp(scheduler.started_at) + " · " + scheduler.status
                  : "Awaiting scheduled invocation",
              ],
              [
                "Jobs completed in that invocation",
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
