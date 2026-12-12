import Link from "next/link";
import { studies } from "@/server/read";
import { title } from "@/server/study";
import { Badge, Header, Empty, Attribution } from "@/components/ui";
import { stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "Research Lab" };
export default async function Page() {
  const list = await studies();
  return (
    <>
      <Header eyebrow="Comparative analysis" title="Research Lab">
        Frozen cohort studies of Solana liquidity withdrawals and their market
        response.
      </Header>
      <div className="sections">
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
      {!list.length && (
        <Empty title="No reviewed studies yet">
          Completed studies appear here after operator review and publication.
        </Empty>
      )}
    </>
  );
}
