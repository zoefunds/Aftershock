import Link from "next/link";
import { Header, Stat, Panel, SourceFoot, Attribution } from "./ui";
import type { marketReport } from "@/server/market-study";
import { fmt, money, signed, stamp, short } from "@/domain/display";
import { ResiliencePublication } from "./resilience-publication";
import { LifecyclePublication } from "./lifecycle-publication";
import { CopyAction } from "./actions";
const shareLabel = (value: string | null) =>
  value !== null && Number(value) > 0 && Number(value) < 0.01
    ? "<0.01"
    : fmt(value, 2);
export function MarketPublication({
  study: s,
}: {
  study: NonNullable<Awaited<ReturnType<typeof marketReport>>>;
}) {
  const d = s.result;
  if (d.kind === "resilience")
    return <ResiliencePublication study={s} result={d} />;
  if (d.kind === "lifecycle")
    return <LifecyclePublication study={s} result={d} />;
  const activity = d.kind !== "fragmentation",
    lead = d.groups[0],
    sensitivity = "sensitivity" in d ? d.sensitivity : null,
    quality = "quality" in d ? d.quality : null;
  return (
    <>
      <Header
        eyebrow={
          s.published_at
            ? "Published research · frozen edition"
            : "Operator draft · review"
        }
        title={d.title}
        action={<CopyAction />}
      >
        {stamp(s.as_of)} · {d.method}
      </Header>
      <div className="stats">
        <Stat
          label="Eligible pools"
          value={String(d.eligible)}
          hint={d.selected + " selected · " + d.excluded + " excluded"}
        />
        <Stat
          label="Protocols"
          value={String(d.protocols)}
          hint={d.baseMints + " distinct base mints"}
        />
        <Stat
          label="Recorded reserve"
          value={money(d.totalReserve, true)}
          hint="Paired sample"
        />
        <Stat
          label="Recorded volume"
          value={money(d.totalVolume, true)}
          hint="Trailing 24 hours per pool"
        />
      </div>
      <article className="article-card">
        <h2>Finding</h2>
        {sensitivity ? (
          <p>
            <Link href={"/pools/" + sensitivity.largest.pool}>
              The largest observed pool
            </Link>{" "}
            accounted for {fmt(sensitivity.largestShare, 2)}% of eligible
            sampled reserves. Removing that one pool changes its protocol’s
            reserve share from {fmt(sensitivity.raw.share, 2)}% to{" "}
            {fmt(sensitivity.withoutLargest.share, 2)}%. This is a sensitivity
            check on the observed cohort, not an estimate of all Solana
            liquidity.
          </p>
        ) : activity ? (
          <p>
            {lead.group} accounted for {fmt(lead.reserveShare, 2)}% of the
            sample’s observed reserve and {fmt(lead.volumeShare, 2)}% of its
            trailing trading volume. The difference was{" "}
            {signed(lead.gap, " percentage points")}. These shares describe how
            the selected pools were being used at the time of capture.
          </p>
        ) : (
          <p>
            The largest base-mint group by combined reserve,{" "}
            <Link href={"/tokens/" + lead.group}>{short(lead.group)}</Link>,
            appeared in {lead.pools} sampled pools across {lead.protocols}{" "}
            protocols. Its reserve concentration index was {fmt(lead.hhi, 3)}. A
            value of one means all observed reserve for that base mint was in a
            single sampled pool.
          </p>
        )}
      </article>
      {sensitivity && (
        <Panel title="Largest-pool sensitivity" kicker="One-pool exclusion">
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Observed cohort</th>
                  <th>Eligible pools</th>
                  <th>Total reserve</th>
                  <th>{sensitivity.largest.dex} reserve share</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { label: "All eligible pools", scenario: sensitivity.raw },
                  {
                    label: "Without largest pool",
                    scenario: sensitivity.withoutLargest,
                  },
                ].map(({ label, scenario }) => (
                  <tr key={label}>
                    <td>{label}</td>
                    <td>{scenario.n}</td>
                    <td>{money(scenario.total, true)}</td>
                    <td>{fmt(scenario.share, 2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SourceFoot>
            The largest pool is selected by reported USD reserve, with pool
            address as the tie-breaker. The exclusion changes the denominator
            and the selected protocol’s numerator; it does not reweight or
            replace the sample.
          </SourceFoot>
        </Panel>
      )}
      {quality && (
        <Panel
          title="Observations needing review"
          kicker="Data-quality screens"
        >
          <div className="content">
            <p>
              {quality.length} of {d.eligible} eligible pools crossed a
              descriptive anomaly threshold. These pools remain in the
              reported-value totals; a flag is not proof of an incorrect value.
            </p>
            <p className="scroll-cue">
              Scroll the table horizontally for screens and source records →
            </p>
          </div>
          {quality.length > 0 && (
            <div
              className="table-scroll"
              tabIndex={0}
              aria-label="Scrollable data-quality observations"
            >
              <table className="quality-table">
                <thead>
                  <tr>
                    <th>Pool</th>
                    <th>Protocol</th>
                    <th>Reported reserve</th>
                    <th>Trailing volume</th>
                    <th>Screen</th>
                    <th>Source record</th>
                  </tr>
                </thead>
                <tbody>
                  {quality.map((p) => (
                    <tr key={p.pool}>
                      <td>
                        <Link href={"/pools/" + p.pool}>{short(p.pool)}</Link>
                      </td>
                      <td>{p.dex}</td>
                      <td>{money(p.reserve, true)}</td>
                      <td>{money(p.volume, true)}</td>
                      <td>{p.flags.join("; ")}</td>
                      <td>{p.source ?? "Unavailable"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <SourceFoot>
            Screens flag reported reserve at or above $100 million and trailing
            volume above 100 times reserve. They do not change the published
            denominators or verify USD valuation.
          </SourceFoot>
        </Panel>
      )}
      <Panel
        title={
          activity
            ? "Reserve share versus volume share"
            : "Reserve fragmentation by base mint"
        }
      >
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                {[
                  activity ? "Protocol" : "Base mint",
                  "Pools",
                  "Reserve share",
                  "Volume share",
                  activity ? "Difference · pp" : "Reserve HHI",
                  "Pool evidence",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.groups.map((g) => (
                <tr key={g.group}>
                  <td>
                    <Link
                      href={
                        activity
                          ? "/markets?dex=" + g.group
                          : "/tokens/" + g.group
                      }
                    >
                      {activity ? g.group : short(g.group)}
                    </Link>
                  </td>
                  <td>{g.pools}</td>
                  {[g.reserveShare, g.volumeShare].map((v, i) => (
                    <td key={i}>
                      {v === null ? (
                        "—"
                      ) : (
                        <span className="share-meter">
                          <i style={{ width: Math.max(1, Number(v)) + "%" }} />
                          {shareLabel(v)}%
                        </span>
                      )}
                    </td>
                  ))}
                  <td>{activity ? signed(g.gap, "") : fmt(g.hhi, 3)}</td>
                  <td>
                    <Link href={"/pools/" + g.example}>Inspect pool ↗</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceFoot>
          Frozen cohort snapshot · each pool counted once · CoinGecko USD
          reserve and trailing USD volume
        </SourceFoot>
      </Panel>
      <article className="article-card">
        <h2>Method and limitations</h2>
        <p>
          We kept the latest captured observation within 60 minutes before the
          study cutoff for each selected pool. A pool needed both reserve and
          volume to enter either denominator. Snapshot times ranged from{" "}
          {stamp(d.earliest)} to {stamp(d.latest)}. Shares divide each group’s
          sum by the corresponding sample total. HHI sums squared pool reserve
          shares within a base-mint group.
        </p>
        <p>
          The rotating, volume-ranked cohort and pool limit affect
          representation. A pool’s USD reserve includes both assets. Turnover
          uses the provider’s trailing window. Different protocol designs and
          price movements affect interpretation. The figures do not establish
          migration or rank protocol resilience.
        </p>
        {sensitivity && (
          <p>
            The sensitivity calculation repeats the reserve share after
            excluding exactly one largest eligible pool. It tests dependence on
            that observation, not whether the provider’s valuation is correct.
            The removed pool reported {money(sensitivity.largest.reserve, true)}{" "}
            from CoinGecko at {stamp(sensitivity.largest.captured)}; its source
            record is {sensitivity.largest.source ?? "unavailable"}.
          </p>
        )}
        <h2>Reproduce this edition</h2>
        <p>
          Run <code>pnpm market:study verify {s.id}</code> against the research
          database. The command recalculates every group from the frozen pool
          inputs.
        </p>
        <p className="digest">Input SHA-256 · {s.input_digest}</p>
        <p className="digest">Result SHA-256 · {s.result_digest}</p>
        <details>
          <summary>Source references ({s.refs.length} selected pools)</summary>
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Pool</th>
                  <th>Source record</th>
                  <th>Captured</th>
                </tr>
              </thead>
              <tbody>
                {s.refs.map((x) => (
                  <tr key={x.pool}>
                    <td>
                      <Link href={"/pools/" + x.pool}>{short(x.pool)}</Link>
                    </td>
                    <td>{x.source ?? "Missing eligible snapshot"}</td>
                    <td>{stamp(x.captured)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        <Attribution />
      </article>
    </>
  );
}
