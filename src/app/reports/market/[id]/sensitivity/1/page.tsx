import Link from "next/link";
import { notFound } from "next/navigation";
import { publishedSensitivity } from "@/server/market-study";
import { idSchema } from "@/server/read";
import { Header, Panel, SourceFoot } from "@/components/ui";
import { money, fmt, stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export default async function Supplement({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const s = await publishedSensitivity(id);
  if (!s) notFound();
  const r = s.result;
  return (
    <>
      <Header
        eyebrow="Frozen market study · sensitivity supplement"
        title="How much can one pool change a DEX’s share?"
      >
        An independent calculation on the published cohort captured through{" "}
        {stamp(s.asOf)}.
      </Header>
      <Panel title="Finding">
        <div className="content">
          <p>
            The largest pool, {r.largest.name}, accounted for{" "}
            {fmt(r.largestShare)}% of reported reserves across {r.raw.n}{" "}
            eligible pools. Its protocol, {r.largest.dex}, represented{" "}
            {fmt(r.raw.share)}% of the sample. Removing that one record leaves{" "}
            {fmt(r.withoutLargest.share)}% for the same protocol.
          </p>
        </div>
        <SourceFoot>
          Marked reserve USD from the original CoinGecko records. These
          comparisons measure sensitivity to inclusion.
        </SourceFoot>
      </Panel>
      <Panel title="Reproduce the comparison">
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                {[
                  "Inclusion rule",
                  "Pools",
                  "Sample USD",
                  "Protocol USD",
                  "Protocol share",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Original eligible sample", r.raw],
                ["Exclude largest pool", r.withoutLargest],
                ["Exclude reported reserves ≥ $100M", r.belowThreshold],
              ].map((entry) => {
                const label = String(entry[0]);
                const row = entry[1] as typeof r.raw;
                return (
                  <tr key={label}>
                    <td>{label}</td>
                    <td>{row.n}</td>
                    <td>{money(row.total)}</td>
                    <td>{money(row.group)}</td>
                    <td>{row.share == null ? "—" : fmt(row.share) + "%"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <SourceFoot>
          Share is the sum of protocol reserves divided by the sum of all
          included reserves.
        </SourceFoot>
      </Panel>
      <section className="article-card">
        <h2>Sources and limitations</h2>
        <p>
          Of {r.selected} selected pools, {r.missing} lacked reserve or volume.
          Each remaining pool contributes one stored observation. Price-based
          reserve values depend on the underlying token valuations. Neither
          exclusion rule establishes whether a pool valuation is accurate.
        </p>
        <p>
          Largest-record source{" "}
          <code className="break">{r.largest.source}</code> ·{" "}
          <Link className="data-link" href={"/pools/" + r.largest.pool}>
            Inspect pool identity
          </Link>
        </p>
        <p className="digest">Frozen input SHA-256 · {s.inputDigest}</p>
        <p className="digest">Supplement SHA-256 · {s.digest}</p>
        <p>
          Method {r.method} ·{" "}
          <Link className="data-link" href={"/reports/market/" + id}>
            Read the original edition
          </Link>
        </p>
      </section>
    </>
  );
}
