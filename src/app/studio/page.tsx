import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { session } from "@/server/auth";
import { idSchema } from "@/server/read";
import { marketReports, marketReport } from "@/server/market-study";
import { MarketPublication } from "@/components/market-publication";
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
  searchParams: Promise<{ preview?: string }>;
}) {
  const signedIn = await session(
    (await cookies()).get("aftershock_session")?.value,
  );
  const { preview } = await searchParams;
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
  const [list, editions] = await Promise.all([
    reports(),
    marketReports("", signedIn),
  ]);
  return (
    <>
      <Header eyebrow="Evidence-backed publication" title="Research Studio">
        Review the immutable inputs, analytical method and published revision of
        a market investigation.
      </Header>
      <Panel title="Market research editions">
        <div className="content">
          <p>
            Freeze observations to study withdrawal resilience, protocol
            activity, token-level liquidity fragmentation, a mint’s observable
            market lifecycle or the influence of the largest observed pool.
            Every edition retains its sample, time bounds, calculation method
            and source references.
          </p>
          {signedIn ? (
            <StudioControls />
          ) : (
            <Link className="button" href="/admin">
              Sign in to generate research
            </Link>
          )}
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
