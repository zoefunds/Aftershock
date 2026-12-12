import Link from "next/link";
import { marketReports } from "@/server/market-study";
import { studies } from "@/server/read";
import { title } from "@/server/study";
import { Badge, Header, Empty, Attribution } from "@/components/ui";
import { stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "Research Lab" };
export default async function Page() {
  const [list, editions] = await Promise.all([studies(), marketReports()]);
  return (
    <>
      <Header eyebrow="Comparative analysis" title="Research Lab">
        Frozen cohort studies of Solana liquidity withdrawals and their market
        response.
      </Header>
      <div className="sections">
        {editions.map((e) => (
          <article className="article-card" key={e.id}>
            <Badge tone="green">Published study</Badge>
            <h2>{e.title}</h2>
            <p>
              {stamp(e.as_of)} · {e.kind}
            </p>
            <Link className="text-action" href={"/reports/market/" + e.id}>
              Inspect the edition →
            </Link>
            <div>
              <Attribution />
            </div>
          </article>
        ))}
        {list.map((s) => (
          <article className="article-card" key={s.id}>
            <Badge tone="green">Published study</Badge>
            <h2>{title}</h2>
            <p>
              {s.n} retained tokens · {stamp(s.as_of)}
            </p>
            <Link className="text-action" href={"/research/" + s.id}>
              Inspect the study →
            </Link>
            <div>
              <Attribution />
            </div>
          </article>
        ))}
      </div>
      {!list.length && !editions.length && (
        <Empty title="No reviewed studies yet">
          Completed studies appear here after operator review and publication.
        </Empty>
      )}
    </>
  );
}
