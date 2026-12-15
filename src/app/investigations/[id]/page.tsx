import Link from "next/link";
import { eventValuation, reasons, valuationMethod } from "@/server/integrity";
import { notFound } from "next/navigation";
import { detail, replay, idSchema } from "@/server/read";
import { crossReplay } from "@/server/cross-replay";
import { ReplayDesk } from "@/components/replay";
import { CopyAction } from "@/components/actions";
import { SaveAction } from "@/components/reading-list";
import { Header, Stat } from "@/components/ui";
import { money, stamp, signed } from "@/domain/display";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ window?: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const w = (await searchParams).window ?? "6h";
  if (!["30m", "1h", "6h", "24h"].includes(w)) notFound();
  const [record, data, valuation] = await Promise.all([
    detail(id),
    replay(id, w),
    eventValuation(id),
  ]);
  if (!record || !data) notFound();
  const e = record.event,
    lwi = record.metrics[0]?.lwi;
  const comparison = await crossReplay(e.pool, e.mint, e.t0, data.lo, data.hi);
  return (
    <>
      <Link className="heading-link" href="/investigations">
        ← Investigations
      </Link>
      <Header
        eyebrow="Liquidity withdrawal"
        title={e.name}
        action={
          <div className="market-links">
            <SaveAction
              href={"/investigations/" + id}
              title={e.name}
              kind="Investigation"
            />
            <CopyAction />
          </div>
        }
      >
        {stamp(e.t0)} · {e.dex} · {e.severity} observed magnitude
      </Header>
      <div className="stats">
        <Stat
          label="Provider-reported withdrawal"
          value={
            valuation?.valuation_status === "Flagged"
              ? "Flagged USD"
              : money(e.usd, true)
          }
          hint={valuation?.valuation_status + " · Combined token-leg value"}
          tone="negative"
        />
        <Stat
          label="Withdrawal intensity"
          value={signed(lwi?.value)}
          hint={
            lwi?.reason
              ? "Historical baseline unavailable"
              : "Relative to pre-event reserve"
          }
        />
        <Stat
          label="Transaction"
          value={
            e.rpc_status === "found_success"
              ? "Found"
              : e.rpc_status.replaceAll("_", " ")
          }
          hint={"Pool association · " + e.association}
        />
        <Stat
          label="Market"
          value="Solana"
          hint="Open pool intelligence →"
          href={"/pools/" + e.pool}
        />
      </div>
      {valuation && (
        <section className="article-card" id="valuation">
          <h2>USD valuation · {valuation.valuation_status}</h2>
          <p>
            CoinGecko supplied the combined USD value. Finalized token movements
            establish quantities. Independent USD reconciliation requires
            event-time prices for both mints.
          </p>
          {(valuation.flags as string[]).map((reason) => (
            <p key={reason}>{reasons[reason]}</p>
          ))}
          <dl className="meta-list">
            <div>
              <dt>Provider’s base-token price</dt>
              <dd>{money(valuation.base_price)}</dd>
            </div>
            <div>
              <dt>Recent closed five-minute base price</dt>
              <dd>
                {money(valuation.reference_price)}
                {valuation.reference_close &&
                  " · " + stamp(valuation.reference_close)}
              </dd>
            </div>
            <div>
              <dt>Earlier observed reserve</dt>
              <dd>
                {money(valuation.earlier_reserve)}
                {valuation.reserve_at && " · " + stamp(valuation.reserve_at)}
              </dd>
            </div>
            <div>
              <dt>Independently reconciled USD</dt>
              <dd>{money(valuation.reconciled_usd)}</dd>
            </div>
          </dl>
          <details>
            <summary>Inspect valuation provenance</summary>
            <p>
              Event observed {stamp(valuation.t)}. Provider response collected{" "}
              {stamp(valuation.fetched_at)}. Rule version {valuationMethod}.
            </p>
            <p className="break">
              CoinGecko source {valuation.source_id} · {valuation.endpoint} ·
              normalized SHA-256 {valuation.digest}
            </p>
          </details>
          <Link className="text-action" href={"/integrity?pool=" + e.pool}>
            Inspect this pool’s valuation sample →
          </Link>
        </section>
      )}
      <ReplayDesk
        key={id + w}
        data={data}
        record={record}
        windowName={w}
        comparison={comparison}
        valuationStatus={valuation?.valuation_status ?? "Unavailable"}
      />
      <section className="article-card">
        <h2>What the evidence shows</h2>
        <p>
          CoinGecko recorded a liquidity withdrawal in {e.name} at {stamp(e.t0)}
          . The provider-reported USD value is {money(e.usd)}
          {valuation?.valuation_status === "Flagged"
            ? " and failed the independent valuation screen."
            : "."}{" "}
          The replay aligns the observation with closed USD price bars. Other
          market activity can also affect returns.
        </p>
        {record.related.length > 0 && (
          <div className="inline-actions">
            {record.related.map((r) => (
              <Link
                className="text-action"
                key={r.id}
                href={"/investigations/" + r.id}
              >
                Related event · {stamp(r.t0)} →
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
