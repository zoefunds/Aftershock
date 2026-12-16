import Link from "next/link";
import { venues } from "@/server/ecosystem";
import { events, plain } from "@/server/read";
import { Feed } from "@/components/feed";
import { EventFilters } from "@/components/event-filters";
import { Header, Panel, SourceFoot } from "@/components/ui";
export const dynamic = "force-dynamic";
export const metadata = { title: "Investigations" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const q = plain(await searchParams);
  const [result, dexes] = await Promise.all([events(q), venues()]);
  const next = new URLSearchParams(q);
  if (result.nextCursor) next.set("cursor", result.nextCursor);
  return (
    <>
      <Header eyebrow="Event ledger" title="Investigations">
        Explore observed withdrawal events across the monitored Solana sample.
      </Header>
      <Panel
        title="Withdrawal events"
        action={
          <Link className="heading-link" href="/methodology">
            Method 1.0.0 ↗
          </Link>
        }
      >
        <EventFilters q={q} dexes={dexes} action="/investigations" />
        <Feed items={result.items} />
        {result.nextCursor && (
          <div className="pagination">
            <Link className="button" href={"/investigations?" + next}>
              Next page →
            </Link>
          </div>
        )}
        <SourceFoot>
          Observed within collected windows. Flagged USD values are labeled in
          the ledger and remain inspectable in the event. Unindexed activity may
          be absent.
        </SourceFoot>
      </Panel>
    </>
  );
}
