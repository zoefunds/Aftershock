import Link from "next/link";
import { findPools, events, reports } from "@/server/read";
import { Header, Panel, SourceFoot, Empty, Badge } from "@/components/ui";
import { Feed } from "@/components/feed";
import { short } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "Workspace search" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cursor?: string; type?: string }>;
}) {
  const { q = "", cursor, type } = await searchParams;
  if (q.length > 100)
    return <Empty title="Search is too long">Use up to 100 characters.</Empty>;
  const [p, e, r] = await Promise.all([
    findPools(q, cursor),
    q.length >= 3 ? events({ q, limit: "8" }) : null,
    q.length >= 3 ? reports(q, 8) : null,
  ]);
  return (
    <>
      <Header
        eyebrow="Discovery"
        title={type === "pools" ? "Pool directory" : "Workspace search"}
      >
        Search the stored Solana universe by token, pair or address.
      </Header>
      <form className="controls">
        <label>
          Search records
          <input
            name="q"
            minLength={3}
            maxLength={100}
            defaultValue={q}
            placeholder="Token or pool address"
          />
        </label>
        <button className="primary">Search</button>
      </form>
      <Panel title="Pool directory">
        {p.items.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Pool</th>
                  <th>Address</th>
                  <th>DEX</th>
                  <th>Coverage</th>
                </tr>
              </thead>
              <tbody>
                {p.items.map((v) => (
                  <tr key={v.address}>
                    <td>
                      <Link className="data-link" href={"/pools/" + v.address}>
                        {v.name}
                      </Link>
                    </td>
                    <td className="mono">{short(v.address)}</td>
                    <td>{v.dex}</td>
                    <td>
                      <Badge>{v.active ? "Monitored" : "Discovered"}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No matching pools">
            Try a token symbol or a case-sensitive address.
          </Empty>
        )}
        {p.nextCursor && (
          <Link
            className="button"
            href={"/search?" + new URLSearchParams({ q, cursor: p.nextCursor })}
          >
            Next pools →
          </Link>
        )}
        <SourceFoot>Stored discovery records</SourceFoot>
      </Panel>
      {e && (
        <Panel title="Investigations">
          <Feed items={e.items} />
        </Panel>
      )}
      {r && (
        <Panel title="Reports">
          <div className="content">
            {r.items.length
              ? r.items.map((v) => (
                  <Link key={v.id} href={"/reports/" + v.slug}>
                    {v.title}
                  </Link>
                ))
              : "No matching published reports."}
          </div>
        </Panel>
      )}
    </>
  );
}
