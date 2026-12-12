import { events } from "@/server/read";
import { Header, Panel, SourceFoot } from "@/components/ui";
import { Feed } from "@/components/feed";
export const dynamic = "force-dynamic";
export const metadata = { title: "Event Replay" };
export default async function Page() {
  const feed = await events({ limit: "50" });
  return (
    <>
      <Header eyebrow="Historical evidence" title="Event replay">
        Choose an observed shock to replay its market response and inspect
        transaction-level evidence.
      </Header>
      <Panel title="Select an investigation">
        <Feed items={feed.items} />
        <SourceFoot>
          Recent qualifying withdrawals across sampled event-capable protocols
        </SourceFoot>
      </Panel>
    </>
  );
}
