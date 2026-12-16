import Link from "next/link";
import { Header, Panel, SourceFoot, Empty } from "@/components/ui";
import {
  flowLedger,
  migrations,
  protocolFlows,
  venues,
} from "@/server/ecosystem";
import { ProtocolFlows } from "@/components/protocol-flows";
import { FlowLedger } from "@/components/flow-ledger";
import { short, fmt } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "Liquidity flows" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ dex?: string; period?: string; kind?: string }>;
}) {
  const q = await searchParams,
    dex = (q.dex || "").slice(0, 100),
    hours = q.period === "24h" ? 24 : 168;
  const kind = q.kind === "add" || q.kind === "remove" ? q.kind : "";
  const [ledger, links, registry, protocolActivity] = await Promise.all([
    flowLedger(dex, hours, kind),
    migrations(dex, hours),
    venues(),
    protocolFlows(dex, hours, kind),
  ]);
  const list = ledger;
  const selected = registry.find((item) => item.id === dex);
  return (
    <>
      <Header eyebrow="Liquidity intelligence" title="Liquidity flows">
        Trace observed deposits and withdrawals and inspect potential movements
        between pools.
      </Header>
      <form className="filters">
        <label>
          Protocol
          <select name="dex" defaultValue={dex}>
            <option value="">All protocols</option>
            {registry.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Time range
          <select name="period" defaultValue={hours === 24 ? "24h" : "7d"}>
            <option value="24h">24 hours</option>
            <option value="7d">7 days</option>
          </select>
        </label>
        <label>
          Event type
          <select name="kind" defaultValue={kind}>
            <option value="">All direct events</option>
            <option value="add">Deposits</option>
            <option value="remove">Withdrawals</option>
          </select>
        </label>
        <button className="primary">Apply</button>
      </form>
      <Panel
        title="Observed activity by protocol"
        kicker="Direct-event comparison"
      >
        {protocolActivity.length ? (
          <ProtocolFlows
            rows={protocolActivity}
            period={hours === 24 ? "24h" : "7d"}
            kind={kind}
          />
        ) : (
          <Empty title="No direct events in this selection">
            Choose a verified direct-event protocol or a wider time range.
          </Empty>
        )}
        <SourceFoot>
          Screened USD sums provider values after excluding events flagged by
          the documented valuation rules. Missing values remain unavailable. The
          comparison covers stored observations in the selected window;
          incomplete collection can undercount activity. These are gross events,
          not net pool liquidity or assets transferred between protocols. The
          ledger below shows only the 75 most recent records. Each link opens a
          filtered, bounded Data Integrity event sample.
        </SourceFoot>
      </Panel>
      <Panel
        title="Potential liquidity migrations"
        kicker="Cross-pool event candidates"
      >
        {!links.length ? (
          <div className="content">
            <p className="muted">
              No qualifying event pairs in this window. A candidate needs a
              same-mint withdrawal followed within 30 minutes by a comparable
              addition to another pool. This observed sample does not establish
              a migration.
            </p>
          </div>
        ) : (
          <div className="content">
            {links.map((x, i) => (
              <details className="evidence-row" key={i}>
                <summary>
                  {x.origin} ({x.odex}) → {x.destination} ({x.ddex}) ·{" "}
                  {x.classification}
                </summary>
                <p>
                  Mint <Link href={"/tokens/" + x.mint}>{short(x.mint)}</Link> ·{" "}
                  {x.seconds} seconds apart ·{" "}
                  {x.same_actor
                    ? "same recorded sender"
                    : "different or unknown senders"}
                  .
                </p>
                <p>
                  {fmt(x.out_amount, 6)} removed → {fmt(x.in_amount, 6)} added.
                </p>
                <p className="muted">
                  Withdrawal receipt:{" "}
                  {x.withdrawal_receipt
                    ? "finalized and matched to the origin pool"
                    : "pool association not established"}
                  . Deposit receipt:{" "}
                  {x.deposit_receipt
                    ? "finalized and matched to the destination pool"
                    : "pool association not established"}
                  .
                </p>
                <p className="muted">
                  CoinGecko source IDs: withdrawal{" "}
                  <code>{x.withdrawal_source}</code> · deposit{" "}
                  <code>{x.deposit_source}</code>.
                </p>
                {x.shared_token_account && (
                  <p className="muted">
                    The same owner-controlled token account gained this mint in
                    the withdrawal receipt and lost a comparable quantity in the
                    deposit receipt:{" "}
                    <a
                      href={
                        "https://explorer.solana.com/address/" +
                        x.shared_token_account
                      }
                    >
                      {short(x.shared_token_account)} ↗
                    </a>
                    . These net account changes support the candidate; they do
                    not prove an uninterrupted transfer path.
                  </p>
                )}
                <a href={"https://explorer.solana.com/tx/" + x.ws}>
                  Withdrawal transaction ↗
                </a>{" "}
                ·{" "}
                <a href={"https://explorer.solana.com/tx/" + x.ds}>
                  Deposit transaction ↗
                </a>
              </details>
            ))}
          </div>
        )}
        <SourceFoot>
          Inferred candidates. Strong candidates have matched finalized pool
          receipts for both legs, share a recorded sender, differ by at most 5%
          in token quantity and occur within ten minutes. A verified migration
          requires a traced token transfer between the pools; two matched
          receipts alone do not establish one.
        </SourceFoot>
      </Panel>
      <Panel
        title="Direct liquidity events"
        kicker="Provider observations"
        action={
          <Link
            className="text-action"
            href={
              "/integrity?" +
              new URLSearchParams({
                dex,
                kind,
                period: hours === 24 ? "24h" : "7d",
              })
            }
          >
            Review valuation quality →
          </Link>
        }
      >
        {list.length ? (
          <FlowLedger rows={list} />
        ) : selected && !selected.direct_events ? (
          <Empty title="Direct events unsupported for this protocol">
            CoinGecko direct deposit and withdrawal history is currently
            verified for PumpSwap and Meteora DAMM v2. Market snapshots and
            independently decoded Solana instructions have separate coverage.
          </Empty>
        ) : (
          <Empty title="No observed liquidity events">
            No direct event was stored for this filter and window. Check the
            protocol and pool coverage for collection status.
          </Empty>
        )}
        <SourceFoot>
          CoinGecko liquidity-event endpoint · up to 75 recent observations ·
          Solana Explorer
        </SourceFoot>
      </Panel>
    </>
  );
}
