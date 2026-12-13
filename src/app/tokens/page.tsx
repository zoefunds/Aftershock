import Link from "next/link";
import { Header, Panel, Empty, SourceFoot } from "@/components/ui";
import { rows } from "@/server/db";
import { short } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "Token intelligence" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const q = ((await searchParams).q || "").slice(0, 100);
  const tokens = await rows(
    `with members as (select mint,address,dex from pools union select quote,address,dex from pools) select t.mint,t.symbol,count(*)::int pools,count(distinct m.dex)::int venues from members m join tokens t on t.mint=m.mint where $1='' or t.mint=$1 or strpos(lower(t.symbol),lower($1))>0 group by t.mint order by count(distinct m.dex) desc,count(*) desc,t.mint limit 100`,
    [q],
  );
  return (
    <>
      <Header eyebrow="Mint-level evidence" title="Token intelligence">
        Follow the same asset across pools, quote pairs and protocols using its
        Solana mint address.
      </Header>
      <Panel title="Tracked mint directory">
        <form className="filters">
          <label>
            Mint address or symbol
            <input name="q" defaultValue={q} maxLength={100} />
          </label>
          <button className="primary">Find token</button>
        </form>
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Token</th>
                <th>Mint</th>
                <th>Discovered pools</th>
                <th>DEXes</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map((t) => (
                <tr key={t.mint}>
                  <td>
                    <Link href={"/tokens/" + t.mint}>
                      {t.symbol || short(t.mint)}
                    </Link>
                  </td>
                  <td>{short(t.mint)}</td>
                  <td>{t.pools}</td>
                  <td>{t.venues}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!tokens.length && (
          <Empty title="No matching mint">
            Try a full mint address or another symbol.
          </Empty>
        )}
        <SourceFoot>
          Base and quote membership · each mint and pool pair counted once · up
          to 100 mints
        </SourceFoot>
      </Panel>
    </>
  );
}
