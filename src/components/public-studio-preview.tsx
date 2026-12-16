import Link from "next/link";
import type { MarketInput } from "@/domain/market-study";
import type { publicMarketPreview } from "@/server/market-study";
import { money, fmt, short, stamp } from "@/domain/display";
import { Badge, Empty, Panel, SourceFoot, Stat } from "./ui";

type Preview = NonNullable<Awaited<ReturnType<typeof publicMarketPreview>>>;

export function PublicStudioPreview({ data }: { data: Preview }) {
  const { result, inputs } = data;
  const percentage = (value: string | null) =>
    value === null ? "—" : fmt(value, 2) + "%";
  const points = (value: string | null) =>
    value === null ? "—" : fmt(value, 2) + " pp";
  const sensitivity = "sensitivity" in result ? result.sensitivity : null;
  return (
    <>
      <Panel
        title={result.title}
        kicker="Working analysis · current stored cohort"
        action={<Badge>Read-only</Badge>}
      >
        <div className="content">
          <p>
            Calculated {stamp(data.asOf)} from cohort {stamp(data.cohortAt)}.
            This view can change as collection advances. It is not a reviewed
            publication or a permanent historical snapshot.
          </p>
          {result.eligible < 2 || result.protocols < 2 ? (
            <p className="notice" role="status">
              Insufficient comparable priced pools or protocols for a cross-DEX
              conclusion. The observed coverage is shown below.
            </p>
          ) : (
            <p className="sub">
              Reserve is provider-reported USD for both pool assets. Review the{" "}
              <Link href="/integrity">valuation screens</Link> before drawing
              conclusions from large marks. Volume is the provider’s trailing
              24-hour pool volume, not a same-window reserve flow.
            </p>
          )}
        </div>
        <div className="stats content">
          <Stat
            label="Selected pools"
            value={fmt(result.selected)}
            hint="Frozen cohort membership"
          />
          <Stat
            label="Comparable marks"
            value={fmt(result.eligible)}
            hint={`${result.excluded} missing reserve or volume`}
          />
          <Stat
            label="Observed protocols"
            value={fmt(result.protocols)}
            hint="Among comparable marks"
          />
          <Stat
            label="Reported pool reserve"
            value={money(result.totalReserve, true)}
            hint="Includes both assets"
          />
        </div>
        {result.groups.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>
                    {result.kind === "fragmentation" ? "Base mint" : "Protocol"}
                  </th>
                  <th>Pools</th>
                  <th>Reserve share</th>
                  <th>Volume share</th>
                  <th>Difference</th>
                </tr>
              </thead>
              <tbody>
                {result.groups.map((g) => (
                  <tr key={g.group}>
                    <td>
                      <Link
                        href={
                          result.kind === "fragmentation"
                            ? "/tokens/" + g.group
                            : "/markets?dex=" + encodeURIComponent(g.group)
                        }
                      >
                        {result.kind === "fragmentation"
                          ? short(g.group)
                          : g.group}
                      </Link>
                    </td>
                    <td>{g.pools}</td>
                    <td>{percentage(g.reserveShare)}</td>
                    <td>{percentage(g.volumeShare)}</td>
                    <td>{points(g.gap)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No comparable groups">
            Current stored observations do not support this question.
          </Empty>
        )}
        <SourceFoot>
          CoinGecko observations · method {result.method} · {result.eligible} of{" "}
          {result.selected} selected pools with both reserve and volume. Shares
          use only those comparable pools; missing marks are excluded, never
          treated as zero. Difference is volume share minus reserve share in
          percentage points. Correlation does not establish a liquidity movement
          or cause.
        </SourceFoot>
      </Panel>
      {result.kind === "brief" && (
        <Panel
          title="Largest-pool sensitivity"
          kicker="Deterministic comparison"
        >
          {sensitivity ? (
            <div className="content stack">
              <p>
                The largest eligible pool,{" "}
                <Link href={"/pools/" + sensitivity.largest.pool}>
                  {sensitivity.largest.name}
                </Link>
                , represents {percentage(sensitivity.largestShare)} of reported
                sample reserve. Excluding it changes its protocol’s share as
                shown below; this is a sensitivity check, not a correction to
                the provider value.
              </p>
              <dl className="meta-list">
                <div>
                  <dt>All eligible pools</dt>
                  <dd>
                    {sensitivity.raw.n} pools ·{" "}
                    {percentage(sensitivity.raw.share)} of{" "}
                    {money(sensitivity.raw.total, true)}
                  </dd>
                </div>
                <div>
                  <dt>Without largest pool</dt>
                  <dd>
                    {sensitivity.withoutLargest.n} pools ·{" "}
                    {percentage(sensitivity.withoutLargest.share)} of{" "}
                    {money(sensitivity.withoutLargest.total, true)}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <Empty title="Sensitivity unavailable">
              No eligible priced pool supports the comparison.
            </Empty>
          )}
          <SourceFoot>
            CoinGecko provider-reported reserve · method reserve-sensitivity/1 ·
            same eligible pool set, with the largest pool removed in the second
            scenario.
          </SourceFoot>
        </Panel>
      )}
      <Panel title="Source coverage" kicker="Inspect the working sample">
        {inputs.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Pool</th>
                  <th>Protocol</th>
                  <th>Captured UTC</th>
                  <th>Source record</th>
                </tr>
              </thead>
              <tbody>
                {inputs.map((p: MarketInput) => (
                  <tr key={p.pool}>
                    <td>
                      <Link href={"/pools/" + p.pool}>{p.name}</Link>
                    </td>
                    <td>{p.dex}</td>
                    <td>{stamp(p.captured)}</td>
                    <td className="mono">{p.source ?? "No snapshot source"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No selected pools">
            The stored cohort has no selected pool relationships.
          </Empty>
        )}
        <SourceFoot>
          One latest in-window record per selected pool. Source IDs and pool
          pages support independent inspection; this read-only analysis is not a
          frozen edition.
        </SourceFoot>
      </Panel>
    </>
  );
}
