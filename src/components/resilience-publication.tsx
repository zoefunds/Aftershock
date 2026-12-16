import Link from "next/link";
import type { summarizeResilience } from "@/domain/resilience";
import { fmt, short, stamp } from "@/domain/display";
import { CopyAction } from "./actions";
import { Attribution, Header, Panel, SourceFoot, Stat } from "./ui";
import { ResilienceCoverage } from "./resilience-coverage";
import type { marketReport } from "@/server/market-study";
const labels = {
  sol: "SOL-adjusted return · pp",
  peer: "Peer-adjusted return · pp",
  lwi: "Withdrawal / prior reserve · %",
  lrr: "Deposit / withdrawal ratio",
  hhi: "Trading concentration · HHI",
  trades: "Recorded trades",
  volatility: "Realized price volatility · %",
  minutes: "Time to regain prior close · min",
  reserveChange: "Change in marked reserve · %",
};
export function ResiliencePublication({
  study,
  result: r,
}: {
  study: NonNullable<Awaited<ReturnType<typeof marketReport>>>;
  result: ReturnType<typeof summarizeResilience>;
}) {
  return (
    <>
      <Header
        eyebrow={
          study.published_at
            ? "Published research · frozen edition"
            : "Operator draft · review"
        }
        title={r.title}
        action={<CopyAction />}
      >
        Seven days through {stamp(study.as_of)} · 30-minute event windows
      </Header>
      <div className="stats">
        <Stat
          label="Qualifying withdrawals"
          value={String(r.candidates)}
          hint="Mature event windows"
        />
        <Stat
          label="Distinct base mints"
          value={String(r.retained)}
          hint="Earliest qualifying event per mint"
        />
        <Stat
          label="SOL-adjusted outcomes"
          value={String(r.eligible)}
          hint="Price and benchmark available"
        />
        <Stat
          label="Protocols represented"
          value={String(r.protocols)}
          hint="Documented direct liquidity coverage"
        />
      </div>
      <ResilienceCoverage result={r} />
      <Panel
        title="Can these markets be compared?"
        kicker="Cross-DEX matched withdrawals"
      >
        <div className="content">
          {r.comparisons.map((p) => (
            <section key={p.first + p.second}>
              <h3>
                {p.first} and {p.second}
              </h3>
              <p>
                {p.median === null
                  ? `Only ${p.n} comparable pairs met the matching criteria. A cross-DEX estimate requires at least five.`
                  : `Across ${p.n} comparable pairs, the median SOL-adjusted return difference (${p.first} minus ${p.second}) was ${fmt(p.median, 3)} percentage points.`}
              </p>
              {p.n > 0 && (
                <details>
                  <summary>Inspect matched event pairs</summary>
                  {p.pairs.map((pair) => (
                    <p key={pair.first}>
                      <Link href={"/investigations/" + pair.first}>
                        {p.first} event
                      </Link>{" "}
                      ·{" "}
                      <Link href={"/investigations/" + pair.second}>
                        {p.second} event
                      </Link>{" "}
                      · {fmt(pair.difference, 3)} pp ·{" "}
                      {pair.bothCaps
                        ? "both market caps recorded"
                        : "market cap unavailable on at least one side"}
                    </p>
                  ))}
                </details>
              )}
            </section>
          ))}
        </div>
        <SourceFoot>
          One-to-one matches without replacement within each protocol pair.
        </SourceFoot>
      </Panel>
      <Panel
        title="Response at 30 minutes"
        kicker="Protocol medians and eligible observations"
      >
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Measure</th>
                {r.groups.map((g) => (
                  <th key={g.dex}>
                    {g.dex} · {g.count} mints
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
                <tr key={key}>
                  <th scope="row">{labels[key]}</th>
                  {r.groups.map((g) => (
                    <td key={g.dex}>
                      {g.metrics[key].median === null
                        ? "—"
                        : fmt(g.metrics[key].median, 3)}{" "}
                      <small className="subline">n = {g.metrics[key].n}</small>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceFoot>
          Each median requires five usable mints. Each row has its own
          denominator.
        </SourceFoot>
      </Panel>
      <Panel title="Which prices recovered?" kicker="Observed price paths">
        <div className="content">
          {r.groups.map((g) => (
            <section key={g.dex}>
              <h3>{g.dex}</h3>
              <div className="recovery-bar" aria-hidden="true">
                {[
                  g.recovered,
                  g.censored,
                  g.noDecline,
                  g.count - g.recovered - g.censored - g.noDecline,
                ].map(
                  (v, i) =>
                    v > 0 && (
                      <span key={i} data-category={i} style={{ flexGrow: v }} />
                    ),
                )}
              </div>
              <p>
                {g.recovered} recovered after a decline · {g.censored} still
                below baseline at cutoff · {g.noDecline} with no observed
                decline · {g.count - g.recovered - g.censored - g.noDecline}{" "}
                missing a complete path.
              </p>
            </section>
          ))}
        </div>
        <SourceFoot>
          Teal shows recovered prices, coral shows prices still below baseline,
          gray shows no decline and hatching marks missing paths. Crossing times
          use five-minute closes and measure elapsed minutes from the trigger.
        </SourceFoot>
      </Panel>
      <article className="article-card">
        <h2>How to interpret the sample</h2>
        <p>
          We retained the earliest mature qualifying withdrawal per base mint
          across recorded pools on the two protocols with documented
          direct-event coverage. The same mint contributes once. Volume-ranked
          discovery and later enrichment affect which events can be measured. A
          protocol difference describes this observed sample only.
        </p>
        <p>
          Matches require the same quote mint, events within 24 hours, pool ages
          (plus one day) within a factor of three, and positive prior reserves
          and withdrawal intensities within a factor of two. Pre-event realized
          volatility must differ by at most two percentage points. Both reported
          market caps must be within a factor of two when available. Pool age
          approximates trading history. The shortest normalized distances are
          selected first, with event IDs resolving ties.
        </p>
        <p>
          Risk is the square root of summed squared log returns, expressed as a
          percentage. The prior hour needs 12 consecutive volume-bearing
          five-minute closes. Recovery and post-event risk need the last closed
          baseline and all six following closes. The first interval can straddle
          the trigger. Recovery is the first close back at or above baseline
          after a lower close. The recovery-time median includes recovered cases
          only.
        </p>
        <p>
          Trade count requires a covered trade window. Trading HHI needs
          complete coverage and 20 observed trades. Intensity uses a reserve
          captured in the prior ten minutes. Subsequent reserve uses a snapshot
          between 25 and 30 minutes after the event. USD reserve changes include
          asset price movements. Replenishment uses observed deposits from a
          complete event window. Benchmark and peer adjustments use the{" "}
          <Link href="/methodology">
            documented alignment and matching rules
          </Link>
          .
        </p>
        <h2>Reproduce the edition</h2>
        <p>
          <code>pnpm market:study verify {study.id}</code>
        </p>
        <p className="digest">Input SHA-256 · {study.input_digest}</p>
        <p className="digest">Result SHA-256 · {study.result_digest}</p>
        <Attribution />
      </article>
      <Panel title="Event evidence">
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                {[
                  "Pool and event",
                  "Protocol",
                  "Event time · UTC",
                  "SOL-adjusted · pp",
                  "Price path",
                  "Source",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.observations.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link href={"/investigations/" + e.id}>{e.name}</Link>
                  </td>
                  <td>{e.dex}</td>
                  <td>{stamp(e.t0)}</td>
                  <td>{fmt(e.sol, 3)}</td>
                  <td>{e.recovery}</td>
                  <td>
                    <a href={"https://explorer.solana.com/tx/" + e.signature}>
                      Transaction ↗
                    </a>
                    <small className="subline" title={e.source}>
                      {short(e.source)}
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceFoot>
          Each event opens its replay, source references and transaction
          evidence.
        </SourceFoot>
      </Panel>
    </>
  );
}
