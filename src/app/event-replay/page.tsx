import Link from "next/link";
import { events, plain } from "@/server/read";
import { venues } from "@/server/ecosystem";
import { Header, Panel, SourceFoot } from "@/components/ui";
import { Feed } from "@/components/feed";
import { EventFilters } from "@/components/event-filters";
export const dynamic = "force-dynamic";
export const metadata = { title: "Event Replay" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = plain(await searchParams);
  const [feed, dexes] = await Promise.all([
    events({ ...q, limit: "20" }),
    venues(),
  ]);
  const next = new URLSearchParams(q);
  if (feed.nextCursor) next.set("cursor", feed.nextCursor);
  return (
    <>
      <Header eyebrow="Historical evidence" title="Event replay">
        Choose an observed shock to replay its market response and inspect
        transaction-level evidence.
      </Header>
      <Panel title="Select an investigation">
        <EventFilters q={q} dexes={dexes} action="/event-replay" />
        <Feed items={feed.items} />
        {feed.nextCursor && (
          <nav className="pagination" aria-label="Replay event pages">
            <Link className="button" href={"/event-replay?" + next}>
              Next events →
            </Link>
          </nav>
        )}
        <SourceFoot>
          Qualifying withdrawals across sampled event-capable protocols · up to
          20 per page · observed within the selected window
        </SourceFoot>
      </Panel>
    </>
  );
}
