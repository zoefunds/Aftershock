import Link from "next/link";
import type { publicResiliencePreview } from "@/server/market-study";
import { fmt, stamp } from "@/domain/display";
import { Panel, SourceFoot, Stat } from "./ui";
import { ResilienceCoverage } from "./resilience-coverage";

type Preview = Awaited<ReturnType<typeof publicResiliencePreview>>;

export function PublicResiliencePreview({ data }: { data: Preview }) {
  const { result: r } = data;
  const comparable = r.comparisons.some((pair) => pair.n >= 5);
  const outcomes = new Map(
    r.groups.map((group) => [group.dex, group.metrics.sol.n]),
  );
  return (
    <>
      <Panel
        title="Post-withdrawal resilience"
        kicker="Working analysis · current stored evidence"
      >
        <div className="content stack">
          <p>
            Calculated {stamp(data.asOf)} from qualifying withdrawals in the
            preceding seven days, with 30-minute outcome windows. This view can
            change after collection and is not a reviewed publication.
          </p>
          {r.comparisons.length === 0 && (
            <p className="notice" role="status">
              Only one protocol has retained events in this window. A cross-DEX
              estimate requires two protocols and five matched events per pair;
              no protocol ranking is inferred.
            </p>
          )}
          {!comparable && r.comparisons.length > 0 && (
            <p className="notice" role="status">
              No protocol pair has five matched events. The threshold applies
              separately to each pair; no protocol ranking is inferred.
            </p>
          )}
        </div>
        <div className="stats content">
          <Stat
            label="Candidate events"
            value={fmt(r.candidates)}
            hint="Mature 30-minute windows"
          />
          <Stat
            label="Retained mints"
            value={fmt(r.retained)}
            hint="Earliest qualifying event per mint"
          />
          <Stat
            label="SOL-adjusted outcomes"
            value={fmt(r.eligible)}
            hint="Available benchmark and price path"
          />
          <Stat
            label="Represented protocols"
            value={fmt(r.protocols)}
            hint="Verified direct-event coverage"
          />
        </div>
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Protocol</th>
                <th>Retained mints</th>
                <th>SOL-adjusted return</th>
                <th>Complete volatility paths</th>
              </tr>
            </thead>
            <tbody>
              {r.groups.map((g) => (
                <tr key={g.dex}>
                  <td>{g.dex}</td>
                  <td>{g.count}</td>
                  <td>
                    {g.metrics.sol.median === null
                      ? "—"
                      : fmt(g.metrics.sol.median, 3) + " pp"}
                    <small className="subline">n = {g.metrics.sol.n}</small>
                  </td>
                  <td>{g.metrics.volatility.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {r.comparisons.length > 0 && (
          <div className="content stack">
            {r.comparisons.map((pair) => {
              const firstOutcomes = outcomes.get(pair.first) ?? 0;
              const secondOutcomes = outcomes.get(pair.second) ?? 0;
              return (
                <p key={pair.first + pair.second}>
                  {pair.first} / {pair.second}: {pair.n} matched pairs
                  {pair.median === null
                    ? " · estimate withheld"
                    : " · median return difference " +
                      fmt(pair.median, 3) +
                      " pp"}
                  . The two protocols have {firstOutcomes} and {secondOutcomes}{" "}
                  SOL-adjusted outcomes respectively, so at most{" "}
                  {Math.min(firstOutcomes, secondOutcomes)} one-to-one pairs
                  could be formed before applying covariate matching.
                </p>
              );
            })}
          </div>
        )}
        <SourceFoot>
          CoinGecko direct events, OHLCV, reserves and SOL benchmark ·{" "}
          {r.method}. One-to-one matching controls quote asset, event time,
          token age, reserve depth, withdrawal intensity and pre-event
          volatility where available. Five pairs are required for a reported
          median. Temporal relationships do not prove causation.
        </SourceFoot>
      </Panel>
      <ResilienceCoverage result={r} />
      <Panel title="Supporting event sample" kicker="Linked observations">
        {r.observations.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Protocol</th>
                  <th>Observed UTC</th>
                  <th>Event source</th>
                  <th>Outcome coverage</th>
                </tr>
              </thead>
              <tbody>
                {r.observations.slice(0, 50).map((e) => (
                  <tr key={e.id}>
                    <td>
                      <Link href={"/investigations/" + e.id}>{e.name}</Link>
                    </td>
                    <td>{e.dex}</td>
                    <td>{stamp(e.t0)}</td>
                    <td className="mono">{e.source}</td>
                    <td>
                      {e.sol === null ? "No SOL-adjusted outcome" : "Available"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="content notice">
            No retained withdrawal qualifies in the current seven-day window.
          </p>
        )}
        <SourceFoot>
          First {Math.min(50, r.observations.length)} of {r.observations.length}{" "}
          retained mint-level observations, ordered by event time. The working
          view is not a frozen source archive.
        </SourceFoot>
      </Panel>
    </>
  );
}
