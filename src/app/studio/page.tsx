import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { session } from "@/server/auth";
import { idSchema } from "@/server/read";
import {
  marketReports,
  marketReport,
  publicMarketPreview,
} from "@/server/market-study";
import type { MarketStudyKind } from "@/domain/market-study";
import { MarketPublication } from "@/components/market-publication";
import { PublicStudioPreview } from "@/components/public-studio-preview";
import { StudioControls } from "@/components/studio-controls";
import Link from "next/link";
import { reports } from "@/server/read";
import { Header, Panel, SourceFoot, Empty } from "@/components/ui";
import { stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "Research Studio" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string; question?: string }>;
}) {
  const signedIn = await session(
    (await cookies()).get("aftershock_session")?.value,
  );
  const { preview, question } = await searchParams;
  if (preview) {
    if (!signedIn || !idSchema.safeParse(preview).success) notFound();
    const r = await marketReport(preview, true);
    if (!r) notFound();
    return (
      <>
        <MarketPublication study={r} />
        {!r.published_at && (
          <StudioControls id={r.id} digest={r.result_digest} />
        )}
      </>
    );
  }
  const kind: MarketStudyKind | null =
    question === "activity" ||
    question === "fragmentation" ||
    question === "brief"
      ? question
      : null;
  const [list, editions, workingAnalysis] = await Promise.all([
    reports(),
    marketReports("", signedIn),
    kind ? publicMarketPreview(kind) : Promise.resolve(null),
  ]);
  return (
    <>
      <Header eyebrow="Evidence-backed publication" title="Research Studio">
        Explore current stored market evidence without signing in. Reviewed
        publications preserve an immutable result and method.
      </Header>
      <Panel title="Build a working analysis" kicker="Public · read-only">
        <div className="content">
          <p>
            Choose a question to calculate from the latest stored multi-DEX
            cohort. The result shows its observation window, missingness and
            source records. It does not create or publish a report.
          </p>
          <form className="filters" action="/studio">
            <label>
              Research question
              <select name="question" defaultValue={kind ?? "activity"}>
                <option value="activity">DEX reserve and volume</option>
                <option value="fragmentation">Token pool fragmentation</option>
                <option value="brief">Largest-pool sensitivity</option>
              </select>
            </label>
            <button className="primary">Analyze stored evidence</button>
          </form>
        </div>
        <SourceFoot>
          CoinGecko supplies pool observations. This working view reads stored
          data and may change after collection; reviewed editions below have
          permanent URLs.
        </SourceFoot>
      </Panel>
      {kind &&
        (workingAnalysis ? (
          <PublicStudioPreview data={workingAnalysis} />
        ) : (
          <Empty title="No multi-DEX cohort collected">
            A working analysis needs a stored monitored cohort. Check System
            Status for collection progress.
          </Empty>
        ))}
      <Panel title="Market research editions">
        <div className="content">
          <p>
            Freeze observations to study withdrawal resilience, protocol
            activity, token-level liquidity fragmentation, a mint’s observable
            market lifecycle or the influence of the largest observed pool.
            Every edition retains its sample, time bounds, calculation method
            and source references.
          </p>
          <div className="studio-editions stack">
            {editions.map((e) => (
              <p key={e.id}>
                <Link
                  className="text-action"
                  href={
                    e.published_at
                      ? "/reports/market/" + e.id
                      : "/studio?preview=" + e.id
                  }
                >
                  {e.title} · {stamp(e.as_of)} ·{" "}
                  {e.published_at ? "Read edition" : "Review draft"} →
                </Link>
              </p>
            ))}
          </div>
        </div>
        <SourceFoot>Reviewed reports share a permanent URL.</SourceFoot>
      </Panel>
      {signedIn && (
        <Panel title="Operator drafting" kicker="Editorial workspace">
          <div className="content">
            <p>Freeze a new edition for review before permanent publication.</p>
            <StudioControls />
          </div>
        </Panel>
      )}
      <Panel title="Reviewed investigations">
        {list.items.length ? (
          <div className="content registry-list">
            {list.items.map((r) => (
              <section key={r.id}>
                <h3>{r.title}</h3>
                <p>
                  {r.n} distinct tokens · revision {r.latest}
                </p>
                <div className="market-links">
                  <Link
                    className="button"
                    href={"/reports/" + r.slug + "/" + r.latest}
                  >
                    Read revision
                  </Link>
                  <Link className="button" href={"/research/" + r.study}>
                    Study inputs
                  </Link>
                </div>
              </section>
            ))}
          </div>
        ) : (
          <Empty title="Awaiting reviewed research">
            Reviewed publications will appear here.
          </Empty>
        )}
        <SourceFoot>
          Operators generate drafts from frozen cohorts and explicitly approve
          each published revision.
        </SourceFoot>
      </Panel>
      <p>
        <Link className="button" href="/admin">
          Operator sign-in
        </Link>
      </p>
    </>
  );
}
