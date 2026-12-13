import Link from "next/link";
import { Header, Panel, SourceFoot, Empty } from "@/components/ui";
import { reasons, integritySample, valuationMethod } from "@/server/integrity";
import { venues } from "@/server/ecosystem";
import { plain } from "@/server/read";
import { money, stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "Data Integrity" };
export default async function Integrity({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = plain(await searchParams),
    [sample, dexes] = await Promise.all([integritySample(q), venues()]);
  return (
    <>
      <Header eyebrow="Evidence quality" title="Data Integrity">
        Examine how independently reviewed prices and unresolved valuations
        affect the monitored sample. Each USD amount retains its provider
        source.
      </Header>
      <form className="filters" aria-label="Integrity filters">
        <label>
          Protocol
          <select name="dex" defaultValue={q.dex}>
            <option value="">All protocols</option>
            {dexes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Token mint
          <input name="mint" defaultValue={q.mint} maxLength={50} />
        </label>
        <label>
          Pool address
          <input name="pool" maxLength={50} defaultValue={q.pool} />
        </label>
        <label>
          Validation status
          <select name="status" defaultValue={q.status}>
            <option value="">All statuses</option>
            {["Flagged", "Validated", "Provider-reported", "Missing"].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </label>
        <label>
          Anomaly category
          <select name="category" defaultValue={q.category}>
            <option value="">All categories</option>
            {Object.keys(reasons).map((x) => (
              <option key={x} value={x}>
                {x.toLowerCase().replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Event type
          <select name="kind" defaultValue={q.kind}>
            <option value="">Both</option>
            <option value="add">Deposit</option>
            <option value="remove">Withdrawal</option>
          </select>
        </label>
        <label>
          Period
          <select name="period" defaultValue={q.period || "7d"}>
            <option value="7d">7 days</option>
            <option value="24h">24 hours</option>
          </select>
        </label>
        <label>
          Minimum reported USD
          <input
            name="usd"
            type="number"
            step="any"
            min="0"
            defaultValue={q.usd}
          />
        </label>
        <label>
          Transaction evidence
          <select name="evidence" defaultValue={q.evidence}>
            <option value="">Any</option>
            <option value="matched">Decoded, vault direction matched</option>
          </select>
        </label>
        <button className="primary">Apply filters</button>
        <Link className="button" href="/integrity">
          Clear
        </Link>
      </form>
      <Panel
        title="Gross event value by protocol"
        kicker="Matched observations"
      >
        {sample.summary.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {[
                    "Protocol",
                    "Observed",
                    "Provider-reported",
                    "Flagged",
                    "Missing USD",
                    "Validated",
                    "Raw USD",
                    "Excluding flagged USD",
                    "Validated USD",
                    "Latest event",
                  ].map((s) => (
                    <th key={s}>{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sample.summary.map((x) => (
                  <tr key={x.dex}>
                    {[
                      x.dex,
                      x.observations,
                      x.reported,
                      x.flagged,
                      x.missing,
                      x.validated,
                      money(x.raw, true),
                      money(x.screened, true),
                      money(x.reconciled, true),
                      stamp(x.latest),
                    ].map((v, i) => (
                      <td key={i}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No matching observations">
            Adjust the period or filters to inspect another sample.
          </Empty>
        )}
        <SourceFoot>
          Gross amounts sum priced legs of deposits and withdrawals across
          matching records. Screened totals exclude flagged records. A dash
          means no eligible values.
        </SourceFoot>
      </Panel>
      {sample.categories.length > 0 && (
        <Panel title="Why observations were flagged">
          <div className="content">
            <dl className="meta-list">
              {sample.categories.map((x) => (
                <div key={x.flag}>
                  <dt>
                    <Link
                      href={
                        "/integrity?" +
                        new URLSearchParams({ ...q, category: x.flag })
                      }
                    >
                      {reasons[x.flag] || x.flag}
                    </Link>
                  </dt>
                  <dd>{x.observations}</dd>
                </div>
              ))}
            </dl>
          </div>
          <SourceFoot>
            Matching observations per rule. One observation can trigger multiple
            rules.
          </SourceFoot>
        </Panel>
      )}
      <Panel title="Inspect source observations" kicker={valuationMethod}>
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                {[
                  "Event time",
                  "Pool",
                  "Action",
                  "Reported USD",
                  "Price assessment",
                  "Evidence",
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sample.items.map((x) => (
                <tr key={x.provider_id + x.pool}>
                  <td>{stamp(x.t)}</td>
                  <td>
                    <Link href={"/pools/" + x.pool}>{x.name}</Link>
                  </td>
                  <td>{x.kind === "add" ? "Deposit" : "Withdrawal"}</td>
                  <td>{money(x.usd)}</td>
                  <td>
                    {x.valuation_status}
                    {x.flags.length > 0 && (
                      <small className="subline">
                        {x.flags
                          .map((k: string) =>
                            k.toLowerCase().replaceAll("_", " "),
                          )
                          .join(" · ")}
                      </small>
                    )}
                  </td>
                  <td>
                    <Link
                      className="data-link"
                      href={
                        "/integrity/observation?" +
                        new URLSearchParams({
                          pool: x.pool,
                          event: x.provider_id,
                        })
                      }
                    >
                      Review valuation
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceFoot>
          Up to 50 events. Flagged records appear first, then provider-reported
          size. A flag identifies a comparison requiring review.
        </SourceFoot>
      </Panel>
    </>
  );
}
