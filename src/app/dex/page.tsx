import Link from "next/link";
import { Header, Panel, SourceFoot, Empty } from "@/components/ui";
import { ProtocolTable } from "@/components/markets";
import { historicalReserves } from "@/server/ecosystem";
import { money, stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "DEX Intelligence" };
export default async function Page() {
  const history = await historicalReserves();
  return (
    <>
      <Header eyebrow="Solana ecosystem" title="DEX Intelligence">
        Compare reported USD reserves and trading activity in a dated sample of
        monitored Solana markets.
      </Header>
      <ProtocolTable />
      <Panel title="Change in marked reserves" kicker="One-hour comparison">
        {history.length ? (
          <>
            <div className="historical-reserve-table table-scroll" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    {[
                      "DEX",
                      "Paired pools",
                      "Prior reserve",
                      "Latest reserve",
                      "Change USD",
                      "Latest capture",
                    ].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map((x) => (
                    <tr key={x.dex}>
                      <td>{x.dex}</td>
                      <td>{x.pairs}</td>
                      <td>{money(x.before, true)}</td>
                      <td>{money(x.current, true)}</td>
                      <td>{money(x.delta, true)}</td>
                      <td>{stamp(x.latest)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="protocol-cards">
              {history.map((x) => (
                <article className="protocol-card" key={x.dex}>
                  <div className="protocol-card-head">
                    <Link href={"/markets?dex=" + x.dex}>{x.dex}</Link>
                    <span>{x.pairs} paired pools</span>
                  </div>
                  <dl>
                    <div>
                      <dt>Prior marked reserve</dt>
                      <dd>{money(x.before, true)}</dd>
                    </div>
                    <div>
                      <dt>Latest marked reserve</dt>
                      <dd>{money(x.current, true)}</dd>
                    </div>
                    <div>
                      <dt>Change USD</dt>
                      <dd>{money(x.delta, true)}</dd>
                    </div>
                    <div>
                      <dt>Latest capture</dt>
                      <dd>{stamp(x.latest)}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </>
        ) : (
          <Empty title="No comparable snapshot pairs">
            Each pool needs two priced observations 60–90 minutes apart. A
            collection gap or a newly monitored pool can leave this comparison
            unavailable until enough history is retained.
          </Empty>
        )}
        <SourceFoot>
          Same-pool comparisons only. Current legs use a shared one-hour capture
          window; each prior leg is 60–90 minutes earlier. Price movements can
          change USD reserves without deposits or withdrawals.
        </SourceFoot>
      </Panel>
    </>
  );
}
