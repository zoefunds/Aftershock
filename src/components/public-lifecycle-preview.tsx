import Link from "next/link";
import type { publicLifecyclePreview } from "@/server/market-study";
import { fmt, money, short, stamp } from "@/domain/display";
import { Panel, SourceFoot, Stat } from "./ui";

type Preview = Awaited<ReturnType<typeof publicLifecyclePreview>>;

export function PublicLifecyclePreview({ data }: { data: Preview }) {
  const { result: r } = data;
  const events = r.eventTimeline.slice(-30).reverse();
  return (
    <>
      <Panel
        title="Observable token market lifecycle"
        kicker="Working analysis · canonical mint"
      >
        <div className="content stack">
          <p>
            <Link href={"/tokens/" + r.mint}>{short(r.mint)}</Link> · calculated{" "}
            {stamp(data.asOf)}. This is an observed market sequence, not the
            token’s first-ever activity, launchpad origin, graduation or a
            verified migration.
          </p>
          <p className="sub">
            The earliest provider-dated pool in this sample appeared at{" "}
            {stamp(r.earliestPool?.t)}. Direct events are CoinGecko
            observations; {r.rpcMatched} of {r.eventCount}
            signatures have a stored successful finalized receipt containing the
            pool account. That association does not verify USD valuation.
          </p>
        </div>
        <div className="stats content">
          <Stat
            label="Associated pools"
            value={fmt(r.selected)}
            hint={`${r.createdPools} provider creation timestamps`}
          />
          <Stat
            label="Venue identifiers"
            value={fmt(r.protocols)}
            hint="Mint-linked pools"
          />
          <Stat
            label="Direct events"
            value={fmt(r.eventCount)}
            hint={`${r.additions} additions · ${r.removals} removals`}
          />
          <Stat
            label="Recent reported reserve"
            value={money(r.recentReserve, true)}
            hint={`${r.eligible} / ${r.selected} pools within 60 minutes`}
          />
        </div>
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Protocol</th>
                <th>Pools</th>
                <th>Dated creations</th>
                <th>Recent reserves</th>
                <th>Direct events</th>
              </tr>
            </thead>
            <tbody>
              {r.venues.map((v) => (
                <tr key={v.dex}>
                  <td>{v.dex}</td>
                  <td>{v.pools}</td>
                  <td>{v.created}</td>
                  <td>
                    {v.recent === 0 ? "Unavailable" : money(v.reserve, true)}
                  </td>
                  <td>{v.events}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceFoot>
          CoinGecko pool relationships, creation dates, reserve observations and
          supported direct events · {r.method}. The preview rejects histories
          exceeding 100 pools or 150 events rather than silently truncating
          them. Pool reserve includes both assets.
        </SourceFoot>
      </Panel>
      <Panel
        title="Recent direct-event sequence"
        kicker="Source-linked evidence"
      >
        {events.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Observed UTC</th>
                  <th>Pool</th>
                  <th>Action</th>
                  <th>Receipt</th>
                  <th>Source record</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e.pool + e.providerId}>
                    <td>{stamp(e.t)}</td>
                    <td>
                      <Link href={"/pools/" + e.pool}>{e.name}</Link>
                    </td>
                    <td>
                      <a
                        href={"https://explorer.solana.com/tx/" + e.signature}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {e.kind === "add" ? "Addition" : "Removal"} ↗
                      </a>
                    </td>
                    <td>{e.rpcMatched ? "Pool-associated" : "Unverified"}</td>
                    <td className="mono">{e.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="content notice">
            No supported direct liquidity event has been stored for these pools.
          </p>
        )}
        <SourceFoot>
          Latest {events.length} of {r.eventCount} collected direct events. A
          transaction link identifies the provider signature; the receipt label
          reflects separate Solana RPC evidence.
        </SourceFoot>
      </Panel>
    </>
  );
}
