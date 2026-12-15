import Link from "next/link";
import { venues } from "@/server/ecosystem";
import { events, plain } from "@/server/read";
import { Feed } from "@/components/feed";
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
        <form className="filters">
          <label>
            Pool or mint
            <input
              name="q"
              maxLength={100}
              defaultValue={q.q}
              placeholder="Search name or address"
            />
          </label>
          {[
            [
              "period",
              "Period",
              [
                ["7d", "Last 7 days"],
                ["24h", "Last 24 hours"],
              ],
            ],
            [
              "dex",
              "DEX",
              [["", "All DEXes"], ...dexes.map((d) => [d.id, d.name])],
            ],
            [
              "severity",
              "Magnitude",
              [
                ["", "Any magnitude"],
                ["moderate", "Moderate"],
                ["large", "Large"],
              ],
            ],
            [
              "verification",
              "Transaction",
              [
                ["", "All statuses"],
                ["found_success", "Found onchain"],
                ["unavailable", "Unavailable"],
                ["not_checked", "Awaiting check"],
              ],
            ],
            [
              "sort",
              "Sort by",
              [
                ["latest", "Latest"],
                ["magnitude", "Withdrawal size"],
              ],
            ],
          ].map(([key, label, options]) => (
            <label key={String(key)}>
              {String(label)}
              <select name={String(key)} defaultValue={q[String(key)]}>
                {(options as string[][]).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button className="primary">Apply</button>
          <Link className="button" href="/investigations">
            Clear
          </Link>
        </form>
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
