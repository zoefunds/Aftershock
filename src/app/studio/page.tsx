import Link from "next/link";
import { reports } from "@/server/read";
import { Header, Panel, SourceFoot, Empty } from "@/components/ui";
export const dynamic = "force-dynamic";
export const metadata = { title: "Research Studio" };
export default async function Page() {
  const list = await reports();
  return (
    <>
      <Header eyebrow="Evidence-backed publication" title="Research Studio">
        Review the immutable inputs, analytical method and published revision of
        a market investigation.
      </Header>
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
