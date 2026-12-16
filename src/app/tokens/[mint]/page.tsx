import { CopyAction } from "@/components/actions";
import { mintIdentity } from "@/domain/identity";
import { tokenReserveDistribution } from "@/domain/token-distribution";
import Link from "next/link";
import { notFound } from "next/navigation";
import { address } from "@/domain/schemas";
import { tokenMarkets } from "@/server/ecosystem";
import { Header, Panel, Stat, SourceFoot, Empty, Badge } from "@/components/ui";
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
  const distribution = tokenReserveDistribution(d.pools);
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
          value={String(d.counts.total)}
          hint={distribution.listed + " listed · up to 250 displayed"}
        />
        <Stat
          label="Protocols"
          value={String(d.counts.protocols)}
          hint="Base or quote membership"
        />
        <Stat
          label="Observed pool reserve HHI"
          value={fmt(distribution.hhi, 3)}
          hint={
            distribution.comparable +
            " comparable · " +
            distribution.outsideWindow +
            " older"
          }
        />
        <Stat
          label="Holders"
          value={fmt(d.holder?.holders)}
          hint={
            d.holder ? stamp(d.holder.observed_at) : "Awaiting token metadata"
          }
        />
      </div>
      <Panel
        title="Observed pool reserve distribution"
        action={<Badge>{distribution.freshness}</Badge>}
      >
        <div className="content">
          <p>
            Latest recorded pool observation: {stamp(distribution.asOf)}.
            Observed pool reserves total {money(distribution.total, true)}{" "}
            across {distribution.comparable} pools captured within the same
            60-minute window. {distribution.outsideWindow} older or undated
            reserve observations and {distribution.missing} missing reserves are
            shown without a share.
          </p>
          {distribution.comparable === 0 && (
            <p className="notice">
              No comparable reserve window is available for this token. Any
              older pool values below are historical observations only.
            </p>
          )}
        </div>
        {d.pools.length === 0 ? (
          <Empty title="No discovered pools">
            CoinGecko has not returned a pool associated with this mint in the
            monitored directory.
          </Empty>
        ) : (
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
                  <th>Coverage</th>
                </tr>
              </thead>
              <tbody>
                {d.pools.map((p) => {
                  const share = distribution.shares.get(p.address);
                  return (
                    <tr key={p.address}>
                      <td>
                        <Link href={"/pools/" + p.address}>{p.name}</Link>
                      </td>
                      <td>{p.dex}</td>
                      <td>{p.mint === mint ? "Base" : "Quote"}</td>
                      <td>{money(p.reserve, true)}</td>
                      <td>
                        {share == null
                          ? "—"
                          : Number(share) > 0 && Number(share) < 0.01
                            ? "<0.01%"
                            : fmt(share) + "%"}
                      </td>
                      <td>{stamp(p.captured_at)}</td>
                      <td>
                        {p.reserve == null
                          ? "No reported reserve"
                          : distribution.shares.has(p.address)
                            ? "Comparable window"
                            : p.captured_at
                              ? "Outside window"
                              : "No dated snapshot"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <SourceFoot>
          Pool reserve includes both assets; it is not the token’s own reserve.
          Each address enters once. The comparison uses a 60-minute observation
          window among up to 250 listed pools, so it is not an ecosystem census
          or a historical liquidity-flow measurement.
        </SourceFoot>
      </Panel>
      <Panel title="Observable lifecycle">
        <div className="content">
          <p className="sub">
            First provider-dated pool in this sample: {stamp(d.history[0]?.t)}.
            The timeline includes up to 150 dated pool creations and the latest
            60 collected direct liquidity events. Earlier or unindexed activity
            may be absent; this is not the mint creation time.
          </p>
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
              label:
                e.kind === "add"
                  ? "Observed liquidity addition"
                  : "Observed liquidity removal",
              name: e.name,
              href: e.id
                ? "/investigations/" + e.id
                : "https://explorer.solana.com/tx/" + e.signature,
              dex: e.dex,
              evidence:
                "CoinGecko " +
                e.source_id.slice(0, 8) +
                " · " +
                (e.receipt === "found_success"
                  ? "successful receipt associated"
                  : "receipt " +
                    (e.receipt?.replaceAll("_", " ") || "not checked")),
            })),
          ]
            .sort((a, b) => a.t.localeCompare(b.t))
            .map((x, i) => (
              <div className="lifecycle-row" key={i}>
                <time>{stamp(x.t)}</time>
                <span>
                  {x.label} · {x.dex}
                  {"evidence" in x && typeof x.evidence === "string" && (
                    <small className="subline">{x.evidence}</small>
                  )}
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
          CoinGecko pool creation times and direct liquidity events. A provider
          event is an observation; only a matched finalized receipt establishes
          successful onchain association. These milestones do not prove token
          origin, graduation or cross-protocol migration.
        </SourceFoot>
      </Panel>
    </>
  );
}
