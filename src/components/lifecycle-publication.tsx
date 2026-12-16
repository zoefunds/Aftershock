import Link from "next/link";
import type { marketReport } from "@/server/market-study";
import type { summarizeLifecycle } from "@/domain/lifecycle-study";
import { Header, Stat, Panel, SourceFoot, Attribution, Badge } from "./ui";
import { CopyAction } from "./actions";
import { fmt, money, short, stamp } from "@/domain/display";

type Study = NonNullable<Awaited<ReturnType<typeof marketReport>>>;
type Result = ReturnType<typeof summarizeLifecycle>;
const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
function formationBuckets(pools: Result["poolTimeline"]) {
  if (!pools.length)
    return {
      unit: "month",
      buckets: [] as { key: string; label: string; pools: number }[],
    };
  const span = Date.parse(pools.at(-1)!.t) - Date.parse(pools[0].t);
  const unit =
    span <= 48 * 3600000 ? "hour" : span <= 90 * 86400000 ? "day" : "month";
  const counts = new Map<string, number>();
  for (const pool of pools) {
    const key = pool.t.slice(0, unit === "hour" ? 13 : unit === "day" ? 10 : 7);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return {
    unit,
    buckets: [...counts.entries()].map(([key, count]) => {
      const year = key.slice(0, 4);
      const month = key.slice(5, 7);
      const day = key.slice(8, 10);
      const label =
        unit === "month"
          ? `${monthNames[Number(month) - 1]} ${year}`
          : unit === "day"
            ? `${day} ${monthNames[Number(month) - 1]} ${year}`
            : `${day} ${monthNames[Number(month) - 1]} ${key.slice(11, 13)}:00`;
      return { key, label, pools: count };
    }),
  };
}

export function LifecyclePublication({
  study,
  result: d,
}: {
  study: Study;
  result: Result;
}) {
  const formation = formationBuckets(d.poolTimeline);
  const peak = Math.max(1, ...formation.buckets.map((m) => m.pools));
  return (
    <>
      <Header
        eyebrow={
          study.published_at
            ? "Published research · frozen edition"
            : "Operator draft · review"
        }
        title="Observable token market lifecycle"
        action={<CopyAction />}
      >
        <Link href={"/tokens/" + d.mint}>{short(d.mint)}</Link> · cutoff{" "}
        {stamp(study.as_of)} · {d.method}
      </Header>
      <div className="stats">
        <Stat
          label="Associated pools"
          value={String(d.selected)}
          hint={d.createdPools + " provider creation timestamps"}
        />
        <Stat
          label="Venue identifiers"
          value={String(d.protocols)}
          hint="Canonical mint membership"
        />
        <Stat
          label="Direct events"
          value={String(d.eventCount)}
          hint={d.additions + " adds · " + d.removals + " removes"}
        />
        <Stat
          label="Recent reported reserve"
          value={money(d.recentReserve, true)}
          hint={d.eligible + " / " + d.selected + " pools within 60 minutes"}
        />
      </div>
      <Panel
        title="Canonical token identity"
        kicker="Solana mint"
        action={<CopyAction value={d.mint} label="Copy mint address" />}
      >
        <div className="content">
          <p className="code">{d.mint}</p>
          <Link className="text-action" href={"/tokens/" + d.mint}>
            Inspect all observed pools for this mint →
          </Link>
        </div>
        <SourceFoot>
          Pool relationships use the full mint address, not the token symbol.
        </SourceFoot>
      </Panel>
      <article className="article-card">
        <Badge tone="green">Observed sequence · not a migration claim</Badge>
        <h2>Finding</h2>
        <p>
          CoinGecko records {d.selected} distinct pools involving this mint
          across {d.protocols} venue identifiers. The earliest recorded pool
          creation in this sample was on{" "}
          {d.earliestPool?.dex ?? "an unknown venue"} at{" "}
          {stamp(d.earliestPool?.t)}. The latest recorded creation was at{" "}
          {stamp(d.latestPool?.t)}. This is an observed market sequence; it does
          not establish the token’s first activity, launchpad origin, graduation
          or movement of funds between pools.
        </p>
        <p>
          The retained direct-event sample contains {d.additions} reported
          deposits and {d.removals} reported withdrawals. {d.rpcMatched} of{" "}
          {d.eventCount} signatures have a stored successful finalized receipt
          containing the pool account. Pool association corroborates context; it
          does not independently prove an event’s USD valuation or a cross-pool
          transfer path.
        </p>
      </article>
      <Panel title="Pool formation" kicker="Provider creation timestamps">
        {formation.buckets.length > 0 ? (
          <div className="lifecycle-bars">
            {formation.buckets.map((m) => (
              <div className="lifecycle-bar-row" key={m.key}>
                <span>{m.label}</span>
                <span className="lifecycle-bar-track" aria-hidden="true">
                  <i
                    style={{ width: Math.max(3, (100 * m.pools) / peak) + "%" }}
                  />
                </span>
                <strong>{m.pools}</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="content">
            No source-dated pool creation time is available.
          </p>
        )}
        <SourceFoot>
          New pools by UTC {formation.unit}; each bar prints its exact count.
          Dates are provider observations, not independently decoded pool
          creation transactions.
        </SourceFoot>
      </Panel>
      <Panel title="Protocol coverage" kicker="One mint · multiple markets">
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Venue identifier</th>
                <th>Associated pools</th>
                <th>Dated creations</th>
                <th>Recent reserve observations</th>
                <th>Reported reserve</th>
                <th>Direct events</th>
              </tr>
            </thead>
            <tbody>
              {d.venues.map((v) => (
                <tr key={v.dex}>
                  <td>{v.dex}</td>
                  <td>{v.pools}</td>
                  <td>{v.created}</td>
                  <td>{v.recent}</td>
                  <td>{money(v.reserve, true)}</td>
                  <td>{v.events}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceFoot>
          Reserve includes both assets of each pool. An absent recent reserve is
          unavailable, not zero.{" "}
          {d.reserveHhi === null ? (
            <>Reserve concentration is unavailable for this edition.</>
          ) : (
            <>
              The HHI is {fmt(d.reserveHhi, 3)} across {d.eligible} comparable
              reserve observations.
            </>
          )}
        </SourceFoot>
      </Panel>
      <Panel title="Dated pool evidence" kicker="Canonical mint association">
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Recorded creation</th>
                <th>Pool</th>
                <th>Venue</th>
                <th>Mint role</th>
                <th>Pool source</th>
                <th>Recent reserve</th>
                <th>Snapshot source</th>
              </tr>
            </thead>
            <tbody>
              {d.poolEvidence.map((p) => (
                <tr key={p.pool}>
                  <td>{stamp(p.created)}</td>
                  <td>
                    <Link href={"/pools/" + p.pool}>{p.name}</Link>
                  </td>
                  <td>{p.dex}</td>
                  <td>{p.role}</td>
                  <td>{p.source}</td>
                  <td>{money(p.reserve, true)}</td>
                  <td>{p.snapshotSource ?? "No recent snapshot"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceFoot>
          Each address appears once. This includes base and quote membership.
          Snapshot values must be captured in the 60 minutes before the frozen
          cutoff.
        </SourceFoot>
      </Panel>
      <Panel title="Liquidity-event evidence" kicker="CoinGecko direct events">
        <div className="content">
          {d.eventCount > 0 ? (
            <p>
              {d.eventCount} retained events from {d.eventVenues} venue
              identifier{d.eventVenues === 1 ? "" : "s"}, between{" "}
              {stamp(d.firstEvent)} and {stamp(d.lastEvent)}. Open each
              signature to inspect the Solana transaction.
            </p>
          ) : (
            <p>No direct liquidity events are stored for these pools.</p>
          )}
        </div>
        {d.eventCount > 0 && (
          <details className="lifecycle-event-ledger">
            <summary>
              Inspect all {d.eventCount} event records and signatures
            </summary>
            <div className="table-scroll" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th>Event time</th>
                    <th>Pool</th>
                    <th>Venue</th>
                    <th>Provider action</th>
                    <th>Reported USD</th>
                    <th>RPC pool association</th>
                    <th>Source</th>
                    <th>Transaction</th>
                  </tr>
                </thead>
                <tbody>
                  {d.eventTimeline.map((e) => (
                    <tr key={e.pool + e.providerId}>
                      <td>{stamp(e.t)}</td>
                      <td>
                        <Link href={"/pools/" + e.pool}>{e.name}</Link>
                      </td>
                      <td>{e.dex}</td>
                      <td>{e.kind}</td>
                      <td>{money(e.usd, true)}</td>
                      <td>
                        {e.rpcMatched ? "Matched receipt" : "Not established"}
                      </td>
                      <td>{e.source}</td>
                      <td>
                        <a
                          href={"https://explorer.solana.com/tx/" + e.signature}
                        >
                          Solana Explorer ↗
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
        <SourceFoot>
          CoinGecko classifies the event action. RPC association checks only a
          successful finalized receipt with the pool account; unmatched rows are
          not discarded or relabeled.
        </SourceFoot>
      </Panel>
      <article className="article-card">
        <h2>Method and limitations</h2>
        <p>
          This edition freezes every registered pool involving the
          case-sensitive mint and every stored direct liquidity event for those
          pools through {stamp(study.as_of)}. It requires at least three pools
          across two venue identifiers and caps a complete edition at 100 pools
          and 150 events; larger histories require a different method, not a
          silent sample. {d.sources} distinct source records support the
          retained inputs. Provider discovery and historical coverage bound the
          earliest observable stage.
        </p>
        <p>
          Pool creation times and liquidity classifications come from CoinGecko.
          Direct events have been collected only where entitlement and protocol
          support were verified. Missing events on another venue do not mean no
          activity occurred. Pool reserve values are reported USD marks for both
          assets and can change with prices. Temporal proximity between pools is
          not evidence of a migration or causation.
        </p>
        <h2>Reproduce this edition</h2>
        <p>
          Run <code>pnpm market:study verify {study.id}</code> against the
          research database.
        </p>
        <p className="digest">Input SHA-256 · {study.input_digest}</p>
        <p className="digest">Result SHA-256 · {study.result_digest}</p>
        <Attribution />
      </article>
    </>
  );
}
