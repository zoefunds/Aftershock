import Link from "next/link";
import { notFound } from "next/navigation";
import { study, idSchema } from "@/server/read";
import { Header, Stat, Panel, SourceFoot } from "@/components/ui";
import { StudyCharts } from "@/components/study-charts";
import { stamp, money } from "@/domain/display";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const s = await study(id);
  if (!s) notFound();
  const r = s.result;
  return (
    <>
      <Header
        eyebrow="Frozen cohort study"
        title="Liquidity shock response"
        action={
          <Link className="button" href={"/reports/" + s.slug}>
            Read report →
          </Link>
        }
      >
        {stamp(s.params.start)} — {stamp(s.asOf)} ·{" "}
        {s.params.criteria.dex ?? s.params.criteria.dexes?.join(", ")}
      </Header>
      <div className="stats">
        {[
          ["Discovery", r.discovered, "Volume-ranked sample"],
          ["Monitored", r.monitored, "Selected pools"],
          ["Qualifying events", r.qualifying, "Observed withdrawals"],
          [
            "Retained tokens",
            r.uniqueTokens,
            r.excluded + " repeat events excluded",
          ],
        ].map(([l, v, h]) => (
          <Stat key={l} label={String(l)} value={String(v)} hint={String(h)} />
        ))}
      </div>
      <StudyCharts summary={r.summary} />
      <Panel title="Retained observations">
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Event pool</th>
                <th>Event time UTC</th>
                <th>Withdrawal</th>
              </tr>
            </thead>
            <tbody>
              {s.observations.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link
                      className="data-link"
                      href={"/investigations/" + o.id}
                    >
                      {o.name}
                    </Link>
                  </td>
                  <td>{stamp(o.t0)}</td>
                  <td>{money(o.usd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceFoot>Earliest qualifying event per retained mint</SourceFoot>
      </Panel>
      <section className="article-card prose">
        <h2>Limitations</h2>
        <ul>
          {r.limits.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <p className="break">
          Input digest <code>{s.digest}</code>
        </p>
      </section>
    </>
  );
}
