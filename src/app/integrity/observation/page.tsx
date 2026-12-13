import Link from "next/link";
import { notFound } from "next/navigation";
import { Header, Panel, SourceFoot } from "@/components/ui";
import { address } from "@/domain/schemas";
import { money, stamp } from "@/domain/display";
import { first } from "@/server/db";
import { reasons, valuationMethod } from "@/server/integrity";
export const dynamic = "force-dynamic";
export default async function Observation({
  searchParams,
}: {
  searchParams: Promise<{ pool?: string; event?: string }>;
}) {
  const q = await searchParams;
  if (
    !address.safeParse(q.pool).success ||
    typeof q.event !== "string" ||
    q.event.length > 512
  )
    notFound();
  const row = await first(
    `select v.*,s.endpoint,s.fetched_at,s.digest,i.id,r.status as rpc_status from event_valuations v join source_records s on s.id=v.source_id left join investigations i using(pool,provider_id) left join rpc_transactions r on r.signature=v.signature where v.pool=$1 and v.provider_id=$2`,
    [q.pool, q.event],
  );
  if (!row) notFound();
  return (
    <>
      <Header title={row.name} eyebrow="Data integrity investigation">
        {row.kind === "add" ? "Deposit" : "Withdrawal"} · {stamp(row.t)} ·{" "}
        {row.dex}
      </Header>
      <Panel title={row.valuation_status + " USD valuation"}>
        <div className="content">
          <p>
            Reported {money(row.usd)}.{" "}
            {row.flags.length
              ? "Excluding flags removes this amount from gross event value."
              : "This record passes the listed screens when reference values are available."}{" "}
            Independently reconciled value {money(row.reconciled_usd)}.
          </p>
          {row.flags.map((k: string) => (
            <p key={k}>{reasons[k]}</p>
          ))}
          <dl className="meta-list">
            {[
              [
                "Provider base / quote unit prices",
                money(row.base_price) + " / " + money(row.quote_price),
              ],
              [
                "Earlier base close",
                row.reference_close
                  ? money(row.reference_price) +
                    " · " +
                    stamp(row.reference_close)
                  : "Unavailable",
              ],
              [
                "Earlier reserve",
                row.reserve_at
                  ? money(row.earlier_reserve) + " · " + stamp(row.reserve_at)
                  : "Unavailable",
              ],
              [
                "Base / quote units",
                [row.base_amount ?? "—", row.quote_amount ?? "—"].join(" / "),
              ],
              ["Base mint", row.base_mint ?? "Missing"],
              ["Quote mint", row.quote_mint ?? "Missing"],
              ["RPC lookup", row.rpc_status ?? "Awaiting lookup"],
              ["Retrieved", stamp(row.fetched_at)],
              ["Provider event", row.provider_id],
              ["Provider source", row.source_id],
              ["Endpoint", row.endpoint],
              ["Normalized response SHA-256", row.digest],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="market-links">
            <a href={"https://explorer.solana.com/tx/" + row.signature}>
              Inspect transaction ↗
            </a>
            {row.id && (
              <Link href={"/investigations/" + row.id}>
                Replay market event →
              </Link>
            )}
            <Link href={"/integrity?pool=" + row.pool}>
              Compare pool observations →
            </Link>
          </div>
        </div>
        <SourceFoot>
          {valuationMethod} · All prices in USD · missing observations remain
          unavailable
        </SourceFoot>
      </Panel>
    </>
  );
}
