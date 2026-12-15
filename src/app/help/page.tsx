import Link from "next/link";
import { Header, Panel, SourceFoot } from "@/components/ui";

export const metadata = { title: "Help and support" };

const topics = [
  {
    title: "A chart or capability says awaiting collection",
    body: "Open System Status to compare the last successful collection, eligible direct-event pools and due jobs. A pool can have a market snapshot while historical candles or trades are still unavailable.",
    href: "/status",
    action: "Check live collection status",
  },
  {
    title: "A USD value is flagged or differs from onchain quantities",
    body: "Data Integrity shows provider-reported, screened and independently reviewed values separately. Solana vault quantities verify token movement; they do not by themselves establish a historical USD price.",
    href: "/integrity",
    action: "Inspect valuation evidence",
  },
  {
    title: "No migration or protocol comparison appears",
    body: "A migration needs compatible event legs and a defensible transfer trail. A comparative study needs qualifying observations and matched controls. Empty results disclose those limits instead of manufacturing a conclusion.",
    href: "/flows",
    action: "Review direct-event coverage",
  },
  {
    title: "Reproduce or cite a publication",
    body: "Use the exact revision permalink and digest in its reader. The repository README documents keyless public checks and the full operator workflow from a local database.",
    href: "/reports",
    action: "Browse published reports",
  },
];

export default function Help() {
  return (
    <>
      <Header eyebrow="Research support" title="Help and support">
        Find the source of a missing observation, inspect an analytical limit or
        reproduce a published result.
      </Header>
      <div className="sections">
        {topics.map((topic) => (
          <Panel key={topic.href} title={topic.title}>
            <div className="content">
              <p>{topic.body}</p>
              <Link className="text-action" href={topic.href}>
                {topic.action} →
              </Link>
            </div>
          </Panel>
        ))}
      </div>
      <Panel title="Report a reproducible issue">
        <div className="content">
          <p>
            Include the public page URL, observation timestamp, pool or token
            address, and what result you expected. Do not include API keys or
            private operator credentials.
          </p>
          <a
            className="text-action"
            href="https://github.com/zoefunds/Aftershock/issues/new"
            target="_blank"
            rel="noreferrer"
          >
            Open a public GitHub issue ↗
          </a>
        </div>
        <SourceFoot>
          The public issue tracker is enabled. Operator access is limited to
          collection and editorial work.
        </SourceFoot>
      </Panel>
    </>
  );
}
