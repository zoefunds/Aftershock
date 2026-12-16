import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { session } from "@/server/auth";
import { idSchema } from "@/server/read";
import {
  marketReports,
  marketReport,
  publicMarketPreview,
  publicResiliencePreview,
  publicLifecyclePreview,
} from "@/server/market-study";
import { address } from "@/domain/schemas";
import { MarketPublication } from "@/components/market-publication";
import { PublicStudioPreview } from "@/components/public-studio-preview";
import { PublicResiliencePreview } from "@/components/public-resilience-preview";
import { PublicLifecyclePreview } from "@/components/public-lifecycle-preview";
import {
  PublicStudioControls,
  type PublicQuestion,
} from "@/components/public-studio-controls";
import { StudioControls } from "@/components/studio-controls";
import Link from "next/link";
import { reports } from "@/server/read";
import { Header, Panel, SourceFoot, Empty } from "@/components/ui";
import { short, stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "Research Studio" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string; question?: string; mint?: string }>;
}) {
  const signedIn = await session(
    (await cookies()).get("aftershock_session")?.value,
  );
  const { preview, question, mint: requestedMint = "" } = await searchParams;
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
  const kind: PublicQuestion | null =
    question === "activity" ||
    question === "fragmentation" ||
    question === "brief" ||
    question === "resilience" ||
    question === "lifecycle"
      ? question
      : null;
  const [list, editions] = await Promise.all([
    reports(),
    marketReports("", signedIn),
  ]);
  let workingAnalysis: Awaited<ReturnType<typeof publicMarketPreview>> = null;
  let resilience: Awaited<ReturnType<typeof publicResiliencePreview>> | null =
    null;
  let lifecycle: Awaited<ReturnType<typeof publicLifecyclePreview>> | null =
    null;
  let previewError: string | null = null;
  const mint = requestedMint.slice(0, 44);
  if (kind === "activity" || kind === "fragmentation" || kind === "brief")
    workingAnalysis = await publicMarketPreview(kind);
  if (kind === "resilience") {
    try {
      resilience = await publicResiliencePreview();
    } catch (error) {
      if (error instanceof Error && error.message === "RESILIENCE_SAMPLE_LIMIT")
        previewError =
          "The retained event sample exceeds the bounded public analysis limit.";
      else throw error;
    }
  }
  if (kind === "lifecycle") {
    if (!address.safeParse(mint).success)
      previewError =
        "Enter a valid full Solana mint address to inspect its observed lifecycle.";
    else {
      try {
        lifecycle = await publicLifecyclePreview(mint);
      } catch (error) {
        if (
          error instanceof Error &&
          error.message === "LIFECYCLE_COVERAGE_REQUIRED"
        )
          previewError =
            "Fewer than three stored pools or two venues support this multi-DEX lifecycle question. The token profile may still have individual pool observations.";
        else if (
          error instanceof Error &&
          error.message === "LIFECYCLE_MINT_MISMATCH"
        )
          previewError = "No stored pool relationship was found for this mint.";
        else if (
          error instanceof Error &&
          ["LIFECYCLE_POOL_LIMIT", "LIFECYCLE_EVENT_LIMIT"].includes(
            error.message,
          )
        )
          previewError =
            "This mint exceeds the bounded public analysis limits of 100 pools or 150 direct events. Inspect its token profile instead.";
        else throw error;
      }
    }
  }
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
          <PublicStudioControls question={kind} mint={mint} />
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
        ) : resilience ? (
          <PublicResiliencePreview data={resilience} />
        ) : lifecycle ? (
          <PublicLifecyclePreview data={lifecycle} />
        ) : (
          <Empty title="Analysis coverage unavailable">
            {previewError ??
              "A working analysis needs a stored monitored cohort. Check System Status for collection progress."}
            {kind === "lifecycle" && address.safeParse(mint).success && (
              <>
                {" "}
                <Link href={"/tokens/" + mint}>Open the token profile →</Link>
              </>
            )}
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
          <div className="studio-editions">
            {editions.map((e) => (
              <div className="studio-edition" key={e.id}>
                <span className="studio-edition-kind">
                  {e.kind === "lifecycle"
                    ? "Token lifecycle"
                    : e.kind === "resilience"
                      ? "Market resilience"
                      : e.kind === "fragmentation"
                        ? "Liquidity fragmentation"
                        : e.kind === "brief"
                          ? "Market intelligence brief"
                          : "DEX market activity"}
                </span>
                <Link
                  className="studio-edition-title"
                  href={
                    e.published_at
                      ? "/reports/market/" + e.id
                      : "/studio?preview=" + e.id
                  }
                  aria-label={
                    e.title +
                    " · " +
                    (e.published_at ? "Read edition" : "Review draft")
                  }
                >
                  {e.kind === "lifecycle"
                    ? "Observable market lifecycle"
                    : e.title}
                  <span className="studio-edition-action">
                    {e.published_at ? "Read edition" : "Review draft"} →
                  </span>
                </Link>
                {e.mint && (
                  <span className="studio-edition-mint" title={e.mint}>
                    Mint {short(e.mint)} · full address in edition
                  </span>
                )}
                <span className="studio-edition-meta">
                  {stamp(e.as_of)} · {e.published_at ? "Published" : "Draft"}
                </span>
              </div>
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
