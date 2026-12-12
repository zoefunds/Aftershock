import { notFound } from "next/navigation";
import Link from "next/link";
import { poolCapabilities } from "@/server/ecosystem";
import { poolDetail, bars } from "@/server/read";
import { address } from "@/domain/schemas";
import { Header, Stat, Panel, SourceFoot, Empty } from "@/components/ui";
import { Feed } from "@/components/feed";
import { CopyAction } from "@/components/actions";
import { money, stamp } from "@/domain/display";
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
  const hi = new Date().toISOString(),
    lo = new Date(Date.parse(hi) - 7 * 86400000).toISOString();
  const [history, capability] = await Promise.all([
    bars(addr, lo, hi),
    poolCapabilities(addr),
  ]);
  const values = history.map((v) => +v.close),
    min = Math.min(...values),
    max = Math.max(...values);
  const start = Date.parse(lo) / 1000,
    end = Date.parse(hi) / 1000;
  const path = history
    .map(
      (v, i) =>
        (i && v.time - history[i - 1].time <= 300 ? "L" : "M") +
        (48 + ((v.time - start) / (end - start)) * 635).toFixed(2) +
        " " +
        (
          135 -
          ((+v.close - min) / Math.max(Number.EPSILON, max - min)) * 100
        ).toFixed(2),
    )
    .join(" ");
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
      <Panel title="Historical USD close" kicker="Price history">
        {history.length ? (
          <div className="plot-wrap">
            <svg
              className="plot"
              viewBox="0 0 720 165"
              role="img"
              aria-label={
                "Stored five-minute closes range from " +
                money(min) +
                " to " +
                money(max) +
                " over the last seven days"
              }
            >
              <path
                d={path}
                stroke="var(--accent)"
                fill="none"
                strokeWidth="1.7"
              />
              <text x="4" y="25">
                {money(max)}
              </text>
              <text x="4" y="145">
                {money(min)}
              </text>
            </svg>
            <p className="sub">
              {history.length} stored bars · gaps represent missing
              observations.
            </p>
          </div>
        ) : (
          <Empty title="No stored candles">
            Price history becomes available when the worker collects an eligible
            investigation window.
          </Empty>
        )}
        <SourceFoot>Closed five-minute buckets · last seven days</SourceFoot>
      </Panel>
      <Panel title="Related investigations">
        <Feed items={d.events} />
        <SourceFoot>Pool-specific events</SourceFoot>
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
          <dl className="meta-list">
            {capability?.capabilities.map(([label, state]) => (
              <div key={label}>
                <dt>{label}</dt>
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
              ["Created", stamp(p.created_at)],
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
