import Link from "next/link";
import { marketReports } from "@/server/market-study";
import { reports } from "@/server/read";
import { Badge, Header, Empty, Attribution } from "@/components/ui";
import { stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "Research reports" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cursor?: string }>;
}) {
  const { q = "", cursor } = await searchParams;
  const [result, notes] = await Promise.all([
    reports(q, 20, cursor),
    cursor ? Promise.resolve([]) : marketReports(q),
  ]);
  return (
    <>
      <Header eyebrow="Research archive" title="Published reports">
        Reviewed findings with frozen sources, calculations and revision
        history.
      </Header>
      <form className="controls">
        <label>
          Report title
          <input name="q" defaultValue={q} maxLength={100} />
        </label>
        <button>Search reports</button>
      </form>
      <div className="sections">
        {notes.map((n) => (
          <article className="article-card" key={n.id}>
            <Badge tone="green">Market study · frozen edition</Badge>
            <h2>{n.title}</h2>
            <p>
              {stamp(n.published_at)} · {n.kind}
            </p>
            <Link className="text-action" href={"/reports/market/" + n.id}>
              Read market study →
            </Link>
            <div>
              <Attribution />
            </div>
          </article>
        ))}
        {result.items.map((r) => (
          <article className="article-card" key={r.id}>
            <Badge tone="green">Research report · v{r.latest}</Badge>
            <h2>{r.title}</h2>
            <p>
              {stamp(r.published_at)} · {r.n} retained tokens
            </p>
            <Link className="text-action" href={"/reports/" + r.slug}>
              Open report →
            </Link>
            <div>
              <Attribution />
            </div>
          </article>
        ))}
      </div>
      {!result.items.length && !notes.length && (
        <Empty title="No published reports match">
          Only reviewed, published revisions appear in this archive.
        </Empty>
      )}
      {result.nextCursor && (
        <Link
          className="button"
          href={
            "/reports?" + new URLSearchParams({ q, cursor: result.nextCursor })
          }
        >
          Next reports →
        </Link>
      )}
    </>
  );
}
