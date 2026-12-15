import Link from "next/link";
import { Header, Panel, SourceFoot, Empty, Badge } from "@/components/ui";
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
        send personal alerts.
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
            <div className="content stack">
              {activity.items.map((event) => (
                <article className="evidence-row" key={event.id}>
                  <Badge>{event.dex}</Badge>
                  <p>
                    <Link
                      className="text-action"
                      href={"/investigations/" + event.id}
                    >
                      {event.name} · {money(event.usd)} withdrawal →
                    </Link>
                  </p>
                  <small className="muted">{stamp(event.t0)}</small>
                </article>
              ))}
            </div>
          ) : (
            <Empty title="No recent qualifying investigations">
              The observed window has no matching investigation. Check the
              collection status before treating this as a quiet market.
            </Empty>
          )}
          <SourceFoot>
            CoinGecko direct events in the monitored sample. An observed event
            does not establish a cause or a trading recommendation.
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
            <div className="content stack">
              {editions.slice(0, 8).map((edition) => (
                <article className="evidence-row" key={edition.id}>
                  <Badge tone="green">Market edition</Badge>
                  <p>
                    <Link
                      className="text-action"
                      href={"/reports/market/" + edition.id}
                    >
                      {edition.title} →
                    </Link>
                  </p>
                  <small className="muted">{stamp(edition.published_at)}</small>
                </article>
              ))}
              {revisions.items.map((revision) => (
                <article className="evidence-row" key={revision.id}>
                  <Badge tone="green">
                    Report · revision {revision.latest}
                  </Badge>
                  <p>
                    <Link
                      className="text-action"
                      href={"/reports/" + revision.slug + "/" + revision.latest}
                    >
                      {revision.title} →
                    </Link>
                  </p>
                  <small className="muted">
                    {stamp(revision.published_at)}
                  </small>
                </article>
              ))}
            </div>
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
