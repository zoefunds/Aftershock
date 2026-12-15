import { notFound } from "next/navigation";
import Link from "next/link";
import { poolCapabilities, poolOnchainInstructions } from "@/server/ecosystem";
import { PoolPrice } from "@/components/pool-price";
import { poolPriceHistory } from "@/server/pool-history";
import { poolDetail } from "@/server/read";
import { address } from "@/domain/schemas";
import { Header, Stat, Panel, SourceFoot } from "@/components/ui";
import { Feed } from "@/components/feed";
import { CopyAction } from "@/components/actions";
import { money, short, stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const addr = (await params).address;
  if (!address.safeParse(addr).success) notFound();
  const d = await poolDetail(addr);
  if (!d) notFound();
  const p = d.pool,
    s = d.snapshot;
  const [history, capability, instructions] = await Promise.all([
    poolPriceHistory(addr, p.mint),
    poolCapabilities(addr),
    poolOnchainInstructions(addr),
  ]);
  const direct = capability?.capabilities.find(
    ([label]) => label === "Direct liquidity events",
  )?.[1];
  return (
    <>
      <Header eyebrow={"Pool intelligence · " + p.dex} title={p.name}>
        {p.active ? "Actively monitored" : "Discovered pool"} · Snapshot{" "}
        {stamp(s?.captured_at)}
      </Header>
      <div className="inline-actions">
        <a
          className="text-action"
          href={"https://explorer.solana.com/address/" + addr}
          target="_blank"
          rel="noreferrer"
        >
          Solana Explorer ↗
        </a>
        <CopyAction value={addr} label="Copy pool address" />
      </div>
      <div className="stats">
        <Stat
          label="Base token USD"
          value={money(s?.price)}
          hint="Latest captured snapshot"
        />
        <Stat
          label="Reserve USD"
          value={money(s?.reserve, true)}
          hint="Pool-specific liquidity"
        />
        <Stat
          label="24h volume"
          value={money(s?.volume, true)}
          hint="Provider rolling volume"
        />
        <Stat
          label="24h swaps"
          value={
            s?.transactions
              ? String(s.transactions.buys + s.transactions.sells)
              : "—"
          }
          hint="Reported buys and sells"
        />
      </div>
      <PoolPrice history={history} />
      {instructions.length > 0 && (
        <Panel
          title="Decoded onchain liquidity instructions"
          kicker="Finalized Solana evidence"
        >
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>UTC</th>
                  <th>Instruction</th>
                  <th>Vault balance changes</th>
                  <th>Decoder</th>
                  <th>Transaction</th>
                </tr>
              </thead>
              <tbody>
                {instructions.map((x) => (
                  <tr key={x.signature + ":" + x.ordinal}>
                    <td>{stamp(x.block_time)}</td>
                    <td>
                      {x.instruction}
                      <small className="subline">
                        {capability?.implementation || short(x.program)}
                      </small>
                      <small className="subline">
                        {x.direction_matched
                          ? "Vault direction matched"
                          : "Vault direction unconfirmed"}
                      </small>
                    </td>
                    <td>
                      {x.vaults.map((v) => (
                        <div key={v.vault}>
                          {v.mint ? (
                            <Link href={"/tokens/" + v.mint}>
                              {short(v.mint)}
                            </Link>
                          ) : (
                            "Mint unavailable"
                          )}{" "}
                          · {v.delta ?? "Unknown"} raw units · decimals{" "}
                          {v.decimals ?? "unknown"}
                        </div>
                      ))}
                    </td>
                    <td>
                      {x.version}
                      <small className="subline">Slot {x.slot ?? "—"}</small>
                    </td>
                    <td>
                      <a href={"https://explorer.solana.com/tx/" + x.signature}>
                        Inspect receipt ↗
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SourceFoot>
            Stored finalized Solana instruction samples supplement CoinGecko
            market data. Vault changes are exact raw token units. This sample
            does not establish USD valuation or complete liquidity history.
          </SourceFoot>
        </Panel>
      )}
      <Panel title="Related investigations">
        {d.events.length ? (
          <Feed items={d.events} />
        ) : (
          <div className="content">
            <h3>
              {direct === "Unsupported"
                ? "Direct withdrawal detection is unavailable for this protocol"
                : "No qualifying withdrawal recorded for this pool in the last seven days"}
            </h3>
            <p className="sub">
              {direct === "Unsupported"
                ? "CoinGecko supplies market prices and trading activity for this pool. Its direct liquidity-event endpoint currently covers PumpSwap and Meteora DAMM v2."
                : direct === "Available"
                  ? "An event must pass the documented withdrawal threshold before it enters the investigation ledger."
                  : direct
                    ? "Direct event coverage for this pool: " + direct + "."
                    : "No direct event coverage has been recorded for this pool."}
            </p>
            {d.recent.length > 0 && (
              <div className="table-scroll" tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      <th>Recorded activity</th>
                      <th>UTC</th>
                      <th>Observed USD</th>
                      <th>Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.recent.map((a, i) => (
                      <tr key={i}>
                        <td>{a.kind}</td>
                        <td>{stamp(a.t)}</td>
                        <td>{money(a.usd)}</td>
                        <td>
                          <a
                            href={
                              "https://explorer.solana.com/tx/" + a.signature
                            }
                          >
                            Inspect transaction ↗
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="market-links">
              <Link className="button" href={"/tokens/" + p.mint}>
                Explore this token across pools
              </Link>
              <Link className="button" href="/investigations">
                Browse observed withdrawals
              </Link>
            </div>
          </div>
        )}
        <SourceFoot>
          Pool-specific qualifying withdrawals · separate activity rows show
          recorded trades or direct events.
        </SourceFoot>
      </Panel>
      <Panel title="Analytical capabilities">
        <div className="content">
          <div className="market-links">
            <Link className="button" href={"/tokens/" + p.mint}>
              Base token lifecycle
            </Link>
            <Link className="button" href={"/tokens/" + p.quote}>
              Quote token lifecycle
            </Link>
          </div>
          {capability?.program && (
            <p>
              Finalized pool account owner ·{" "}
              <a
                href={
                  "https://explorer.solana.com/address/" + capability.program
                }
              >
                {capability.implementation || capability.program} ↗
              </a>{" "}
              · slot {capability.slot}
            </p>
          )}
          <dl className="meta-list capability-list">
            {capability?.details.map(([label, state, reason]) => (
              <div key={label}>
                <dt>
                  {label}
                  <small>{reason}</small>
                </dt>
                <dd>{state}</dd>
              </div>
            ))}
          </dl>
        </div>
        <SourceFoot>
          Availability follows stored evidence for this pool. Account ownership
          identifies the deployed program.
        </SourceFoot>
      </Panel>
      <Panel title="Identity and coverage">
        <div className="content">
          <dl className="meta-list">
            {[
              ["Pool", addr],
              ["Base mint", p.mint],
              ["Quote mint", p.quote],
              [
                "Created",
                p.created_at
                  ? stamp(p.created_at)
                  : "Provider omitted creation time",
              ],
              ["Discovered", stamp(p.discovered_at)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className="code">{v}</dd>
              </div>
            ))}
          </dl>
          {d.siblings.map((v) => (
            <Link
              className="text-action"
              key={v.address}
              href={"/pools/" + v.address}
            >
              Same mint · {v.name} →
            </Link>
          ))}
        </div>
      </Panel>
    </>
  );
}
