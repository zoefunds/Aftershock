import Link from "next/link";
import { Header, Panel, SourceFoot, Empty } from "@/components/ui";
import { UpdateList } from "@/components/update-list";
import { events, reports, status } from "@/server/read";
import { marketReports } from "@/server/market-study";
import { money, stamp } from "@/domain/display";

export const dynamic = "force-dynamic";
export const metadata = { title: "Research updates" };

export default async function Updates({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const q = await searchParams;
  const view = q.view === "events" || q.view === "research" ? q.view : "all";
  const [activity, editions, revisions, health] = await Promise.all([
    events({ period: "7d", limit: "8", sort: "latest" }),
    marketReports(),
    reports("", 5),
    status(),
  ]);
  const showEvents = view !== "research";
  const showResearch = view !== "events";
  return (
    <>
      <Header eyebrow="Evidence feed" title="Research updates">
        Recent investigations and reviewed publications from the stored Solana
        sample. This is a public feed, refreshed from the database; it does not
        send personal alerts. Read state is saved only on this device.
      </Header>
      <div className="market-links" aria-label="Update type">
        {[
          ["all", "All updates"],
          ["events", "Investigations"],
          ["research", "Publications"],
        ].map(([key, label]) => (
          <Link
            className={view === key ? "button selected" : "button"}
            aria-current={view === key ? "page" : undefined}
            href={key === "all" ? "/updates" : "/updates?view=" + key}
            key={key}
          >
            {label}
          </Link>
        ))}
      </div>
      <p className="muted">
        Collection: {health.freshness} · latest completed direct-event window{" "}
        {stamp(health.asOf)}. Coverage and publication dates differ.
      </p>
      {showEvents && (
        <Panel
          title="Recent investigations"
          kicker="Last seven days · monitored sample"
          action={
            <Link className="text-action" href="/investigations">
              Full event ledger →
            </Link>
          }
        >
          {activity.items.length ? (
            <UpdateList
              items={activity.items.map((event) => ({
                id: "event:" + event.id,
                href: "/investigations/" + event.id,
                title:
                  event.valuation_status === "Flagged"
                    ? `${event.name} · withdrawal · USD valuation flagged`
                    : `${event.name} · ${money(event.usd)} provider-reported withdrawal`,
                category: event.dex,
                published: stamp(event.t0),
              }))}
            />
          ) : (
            <Empty title="No recent qualifying investigations">
              The observed window has no matching investigation. Check the
              collection status before treating this as a quiet market.
            </Empty>
          )}
          <SourceFoot>
            CoinGecko direct events in the monitored sample. An observed event
            does not establish a cause or a trading recommendation. Flagged USD
            values are withheld from update headlines and remain inspectable in
            the linked investigation.
          </SourceFoot>
        </Panel>
      )}
      {showResearch && (
        <Panel
          title="Reviewed publications"
          kicker="Permanent research editions"
          action={
            <Link className="text-action" href="/reports">
              Full archive →
            </Link>
          }
        >
          {editions.length || revisions.items.length ? (
            <UpdateList
              items={[
                ...editions.slice(0, 8).map((edition) => ({
                  id: "market:" + edition.id,
                  href: "/reports/market/" + edition.id,
                  title: edition.title,
                  category: "Market edition",
                  published: stamp(edition.published_at),
                  research: true,
                })),
                ...revisions.items.map((revision) => ({
                  id: "report:" + revision.id + "-" + revision.latest,
                  href: "/reports/" + revision.slug + "/" + revision.latest,
                  title: revision.title,
                  category: "Report · revision " + revision.latest,
                  published: stamp(revision.published_at),
                  research: true,
                })),
              ]}
            />
          ) : (
            <Empty title="No reviewed publications">
              Public editions appear after an operator reviews and publishes a
              frozen study.
            </Empty>
          )}
          <SourceFoot>
            Each link is a published research artifact with source and
            methodology information.
          </SourceFoot>
        </Panel>
      )}
    </>
  );
}
