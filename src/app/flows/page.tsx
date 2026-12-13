import Link from "next/link";
import { Header, Panel, SourceFoot, Empty } from "@/components/ui";
import { flowLedger, migrations, venues } from "@/server/ecosystem";
import { money, stamp, short, fmt } from "@/domain/display";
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
  const [ledger, links, registry] = await Promise.all([
    flowLedger(
      dex,
      hours,
      q.kind === "add" || q.kind === "remove" ? q.kind : "",
    ),
    migrations(dex, hours),
    venues(),
  ]);
  const kind = q.kind === "add" || q.kind === "remove" ? q.kind : "";
  const list = ledger;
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
        title="Potential liquidity migrations"
        kicker="Paired transaction evidence"
      >
        {!links.length ? (
          <Empty title="No qualifying event pairs">
            The selected window has no observed same-base-mint withdrawal
            followed within 30 minutes by an addition to another pool within the
            amount tolerance.
          </Empty>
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
          Inferred candidates. Strong candidates share a sender, differ by at
          most 5% in token quantity and occur within ten minutes. A verified
          migration requires a traced transfer between the pools.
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
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {[
                    "UTC",
                    "Pool",
                    "Protocol",
                    "Event",
                    "Provider-reported USD",
                    "Evidence",
                  ].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((x) => (
                  <tr key={x.pool + x.provider_id}>
                    <td>{stamp(x.t)}</td>
                    <td>
                      <Link href={"/pools/" + x.pool}>{x.name}</Link>
                    </td>
                    <td>{x.dex}</td>
                    <td>{x.kind === "add" ? "Deposit" : "Withdrawal"}</td>
                    <td>{money(x.usd)}</td>
                    <td>
                      <a href={"https://explorer.solana.com/tx/" + x.signature}>
                        Transaction ↗
                      </a>
                      <small className="subline">
                        {x.status || "RPC not checked"}
                      </small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No observed liquidity events">
            See protocol and pool coverage for collection status.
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
