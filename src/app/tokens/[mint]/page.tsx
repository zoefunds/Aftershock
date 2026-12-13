import { CopyAction } from "@/components/actions";
import { mintIdentity } from "@/domain/identity";
import Link from "next/link";
import { notFound } from "next/navigation";
import { address } from "@/domain/schemas";
import { tokenMarkets } from "@/server/ecosystem";
import { Header, Panel, Stat, SourceFoot, Empty } from "@/components/ui";
import { short, fmt, money, stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ mint: string }>;
}) {
  const { mint } = await params;
  if (!address.safeParse(mint).success) notFound();
  const d = await tokenMarkets(mint);
  if (!d.token) notFound();
  const identity = mintIdentity(mint, d.token.symbol || "");
  const total = d.pools.reduce((n, p) => n + Number(p.reserve || 0), 0),
    priced = d.pools.filter((p) => p.reserve != null);
  const hhi =
    total > 0
      ? priced.reduce((n, p) => n + (Number(p.reserve) / total) ** 2, 0)
      : null;
  return (
    <>
      <Header eyebrow="Token lifecycle" title={d.token.symbol || short(mint)}>
        <a href={"https://explorer.solana.com/address/" + mint}>{mint} ↗</a>
      </Header>
      <div className="market-links">
        <CopyAction value={mint} label="Copy mint address" />
        {identity.reference ? (
          <a href={identity.reference.source}>
            {identity.reference.name} · documented mint ↗
          </a>
        ) : (
          <span>Issuer unverified · symbol from pool metadata</span>
        )}
        {identity.lookalike && (
          <span>Symbol contains visually confusable characters.</span>
        )}
      </div>
      <div className="stats">
        <Stat
          label="Discovered pools"
          value={String(d.pools.length)}
          hint="Up to 250 displayed"
        />
        <Stat
          label="Protocols"
          value={String(new Set(d.pools.map((x) => x.dex)).size)}
          hint="Base or quote membership"
        />
        <Stat
          label="Reserve concentration"
          value={fmt(hhi, 3)}
          hint={"HHI across " + priced.length + " priced pools"}
        />
        <Stat
          label="Holders"
          value={fmt(d.holder?.holders)}
          hint={
            d.holder ? stamp(d.holder.observed_at) : "Awaiting token metadata"
          }
        />
      </div>
      <Panel title="Liquidity distribution">
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Pool</th>
                <th>Protocol</th>
                <th>Mint role</th>
                <th>Pool reserve</th>
                <th>Share</th>
                <th>Observation</th>
              </tr>
            </thead>
            <tbody>
              {d.pools.map((p) => (
                <tr key={p.address}>
                  <td>
                    <Link href={"/pools/" + p.address}>{p.name}</Link>
                  </td>
                  <td>{p.dex}</td>
                  <td>{p.mint === mint ? "Base" : "Quote"}</td>
                  <td>{money(p.reserve, true)}</td>
                  <td>
                    {p.reserve != null && total > 0
                      ? fmt((100 * Number(p.reserve)) / total) + "%"
                      : "—"}
                  </td>
                  <td>{stamp(p.captured_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceFoot>
          Shares use both assets in each pool’s latest recorded USD reserve.
          Snapshot times can differ. This measures pool fragmentation.
        </SourceFoot>
      </Panel>
      <Panel title="Observable lifecycle">
        <div className="content">
          {[
            ...d.history.map((p) => ({
              t: p.t,
              label: "Pool creation",
              name: p.name,
              href: "/pools/" + p.address,
              dex: p.dex,
            })),
            ...d.events.map((e) => ({
              t: e.t,
              label: "Qualifying withdrawal",
              name: e.name,
              href: "/investigations/" + e.id,
              dex: e.dex,
            })),
          ]
            .sort((a, b) => a.t.localeCompare(b.t))
            .map((x, i) => (
              <div className="lifecycle-row" key={i}>
                <time>{stamp(x.t)}</time>
                <span>
                  {x.label} · {x.dex}
                </span>
                <Link href={x.href}>{x.name} ↗</Link>
              </div>
            ))}
        </div>
        {!d.history.length && !d.events.length && (
          <Empty title="Awaiting lifecycle evidence">
            No source-dated milestones have been collected for this mint.
          </Empty>
        )}
        <SourceFoot>
          Provider creation times and recorded market events. Earliest observed
          activity is bounded by discovery and indexer history.
        </SourceFoot>
      </Panel>
    </>
  );
}
