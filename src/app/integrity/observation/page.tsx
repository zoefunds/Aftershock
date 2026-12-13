import Link from "next/link";
import { notFound } from "next/navigation";
import { Header, Panel, SourceFoot } from "@/components/ui";
import { address } from "@/domain/schemas";
import { money, stamp } from "@/domain/display";
import { compareVault, type VaultChange } from "@/domain/vault-quantity";
import { first, rows } from "@/server/db";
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
  const decoded = await rows<{
    instruction: string;
    ordinal: number;
    vaults: VaultChange[];
    version: string;
  }>(
    "select instruction,ordinal,vaults,version from decoded_liquidity where pool=$1 and signature=$2 order by ordinal",
    [row.pool, row.signature],
  );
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
                [row.base_price, row.quote_price]
                  .map((v) => (v == null ? "Missing" : "$" + v))
                  .join(" / "),
              ],
              [
                "Earlier base close",
                row.reference_close
                  ? "$" +
                    row.reference_price +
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
      <Panel title="Transaction vault balances" kicker="Solana evidence">
        {decoded.length ? (
          <div className="content">
            <p>
              The net change covers the whole transaction. Each row compares a
              protocol vault with the CoinGecko event leg for the same mint. A
              quantity match supports the token amount. USD validation also
              requires contemporaneous prices.
            </p>
            {decoded.map((d) => (
              <div key={d.ordinal}>
                <h3>
                  {d.instruction} · instruction {d.ordinal + 1}
                </h3>
                <p>{d.version}</p>
                <div className="table-scroll" tabIndex={0}>
                  <table>
                    <thead>
                      <tr>
                        {[
                          "Vault and mint",
                          "Raw change",
                          "Decimals",
                          "Net token units",
                          "Provider units",
                          "Signed amount match",
                        ].map((t) => (
                          <th key={t}>{t}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {d.vaults.map((v) => {
                        const comparison = compareVault(v, {
                          base_mint: row.base_mint,
                          quote_mint: row.quote_mint,
                          base_amount: row.base_amount,
                          quote_amount: row.quote_amount,
                          kind: row.kind,
                        });
                        return (
                          <tr key={v.vault}>
                            <td>
                              <a
                                href={
                                  "https://explorer.solana.com/address/" +
                                  v.vault
                                }
                              >
                                {v.vault.slice(0, 8)}… ↗
                              </a>
                              {v.mint && (
                                <Link
                                  className="subline"
                                  href={"/tokens/" + v.mint}
                                >
                                  {v.mint.slice(0, 8)}…
                                </Link>
                              )}
                            </td>
                            <td>{v.delta ?? "Missing"}</td>
                            <td>{v.decimals ?? "Missing"}</td>
                            <td>{comparison.units ?? "Missing"}</td>
                            <td>{comparison.reported ?? "Missing"}</td>
                            <td>
                              {comparison.matches === null
                                ? "Insufficient evidence"
                                : comparison.matches
                                  ? "Matches"
                                  : "Differs"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="content">
            No decoded vault changes have been recorded for this pool and
            transaction.
          </p>
        )}
        <SourceFoot>
          Finalized Solana transaction · whole-transaction pre- and post-token
          balances
        </SourceFoot>
      </Panel>
    </>
  );
}
