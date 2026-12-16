import { marketFlags, mintIdentity } from "@/domain/identity";
import Link from "next/link";
import { money, fmt, signed, stamp, short } from "@/domain/display";
import { venues, marketPage, protocolTable } from "@/server/ecosystem";
import { programs } from "@/server/programs";
import { Panel, Empty, SourceFoot } from "./ui";
export async function MarketFilters({
  q,
  action = "/markets",
}: {
  q: Record<string, string>;
  action?: string;
}) {
  const dexes = await venues();
  return (
    <form className="filters" action={action}>
      <label>
        Protocol
        <select name="dex" defaultValue={q.dex || ""}>
          <option value="">All protocols</option>
          {dexes.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Token or pool
        <input
          name="q"
          defaultValue={q.q}
          maxLength={100}
          placeholder="Name, mint or address"
        />
      </label>
      <label>
        Minimum reserve USD
        <input name="reserve" type="number" min="0" defaultValue={q.reserve} />
      </label>
      <label>
        Minimum market cap USD
        <input name="cap" type="number" min="0" defaultValue={q.cap} />
      </label>
      <label>
        Pool age, maximum days
        <input
          name="days"
          type="number"
          min="0"
          max="36500"
          defaultValue={q.days}
        />
      </label>
      <label>
        Coverage
        <select name="active" defaultValue={q.active || ""}>
          <option value="">Discovered sample</option>
          <option value="yes">Actively monitored</option>
        </select>
      </label>
      <label>
        24h price movement
        <select name="anomaly" defaultValue={q.anomaly || ""}>
          <option value="">Any movement</option>
          <option value="yes">Absolute change ≥20%</option>
        </select>
      </label>
      <button className="primary">Apply filters</button>
      <Link className="button" href={action}>
        Reset
      </Link>
    </form>
  );
}
export async function MarketsTable({ q }: { q: Record<string, string> }) {
  const { items: list, page, hasNext } = await marketPage(q);
  const pageHref = (target: number) => {
    const params = new URLSearchParams(q);
    params.set("page", String(target));
    return "/markets?" + params;
  };
  return (
    <Panel
      title="Pool markets"
      action={<span className="chip">{list.length} displayed</span>}
    >
      <MarketFilters q={q} />
      {!list.length ? (
        <Empty
          title={page > 1 ? "No markets on this page" : "No matching markets"}
        >
          {page > 1 ? (
            <>
              The filtered directory ends before page {page}.{" "}
              <Link href={pageHref(page - 1)}>Return to the previous page</Link>
              .
            </>
          ) : (
            "Adjust the protocol, valuation or age filters."
          )}
        </Empty>
      ) : (
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                {[
                  "Pool / base mint",
                  "Protocol",
                  "Reserve USD",
                  "Volume · 24h",
                  "Price · 24h",
                  "Market cap / FDV",
                  "Captured",
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.address}>
                  <td>
                    <Link href={"/pools/" + p.address}>{p.name}</Link>
                    <small className="subline">
                      <Link href={"/tokens/" + p.mint}>{short(p.mint)}</Link> ·{" "}
                      {p.active ? "Monitoring" : "Discovered"}
                    </small>
                    <small className="subline">
                      {mintIdentity(p.mint, p.name.split(" / ")[0]).reference
                        ?.name || "Issuer unverified"}{" "}
                      · quote{" "}
                      <Link href={"/tokens/" + p.quote}>{short(p.quote)}</Link>
                    </small>
                  </td>
                  <td>{programs[p.program] || p.venue || p.dex}</td>
                  <td>
                    {money(p.reserve, true)}
                    {marketFlags(p).map((flag) => (
                      <small className="subline" key={flag}>
                        {flag} · unverified
                      </small>
                    ))}
                  </td>
                  <td>{money(p.volume, true)}</td>
                  <td>{signed(p.change_h24)}</td>
                  <td>
                    {money(p.market_cap, true)} / {money(p.fdv, true)}
                    {p.base_fields_applicable === false && (
                      <small className="subline">
                        Source requested a different or unspecified mint.
                        Base-token marks are unavailable.
                      </small>
                    )}
                  </td>
                  <td>{stamp(p.captured_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(page > 1 || hasNext) && (
        <nav className="pagination" aria-label="Market pages">
          {page > 1 && (
            <Link className="button" href={pageHref(page - 1)}>
              ← Previous page
            </Link>
          )}
          <span className="muted">Page {page}</span>
          {hasNext && (
            <Link className="button" href={pageHref(page + 1)}>
              Next page →
            </Link>
          )}
        </nav>
      )}
      <SourceFoot>
        Latest captured pool record · 100 results per page · pool age measured
        from provider creation time
      </SourceFoot>
    </Panel>
  );
}
export async function ProtocolTable({
  compact = false,
}: {
  compact?: boolean;
}) {
  const data = await protocolTable(),
    monitored = data.filter((d) => d.active > 0),
    shown = compact ? monitored.slice(0, 6) : monitored,
    inactive = compact ? [] : data.filter((d) => d.active === 0);
  const total = data.reduce((n, d) => n + Number(d.reserve || 0), 0);
  return (
    <Panel
      kicker="Cross-DEX comparison"
      title="Liquidity by protocol"
      action={
        compact ? (
          <Link className="heading-link" href="/dex">
            Explore protocols →
          </Link>
        ) : undefined
      }
    >
      {!compact && (
        <div className="content">
          <p className="sub">
            One large provider mark can dominate a protocol share. Review the{" "}
            <Link href="/integrity">data integrity screens</Link> before
            interpreting the comparison.
          </p>
        </div>
      )}
      <div className="table-scroll" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {[
                "Protocol",
                "Active pools",
                "Reported reserve",
                "Share of reported sample",
                "Volume · 24h",
                ...(compact
                  ? []
                  : [
                      "Buys / sells · 24h",
                      "Directory coverage",
                      "Direct event endpoint",
                    ]),
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((d) => (
              <tr key={d.id}>
                <td>
                  <Link href={"/markets?dex=" + d.id}>{d.name}</Link>
                </td>
                <td>{d.active}</td>
                <td>
                  {money(d.reserve, true)}
                  <small className="subline">
                    {d.priced} / {d.active} pools in comparison window
                  </small>
                </td>
                <td>
                  {d.reserve != null && total > 0 ? (
                    <span className="share-meter">
                      <i
                        style={{
                          width:
                            Math.max(1, (100 * Number(d.reserve)) / total) +
                            "%",
                        }}
                      />
                      {(100 * Number(d.reserve)) / total > 0 &&
                      (100 * Number(d.reserve)) / total < 0.1
                        ? "<0.1%"
                        : fmt((100 * Number(d.reserve)) / total, 1) + "%"}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  {money(d.volume, true)}
                  <small className="subline">
                    {d.volume_priced} / {d.active} pools in comparison window
                  </small>
                </td>
                {!compact && (
                  <>
                    <td>
                      {fmt(d.buys)} / {fmt(d.sells)}
                      <small className="subline">
                        {d.activity_priced} / {d.active} pools with both sides
                        in window
                      </small>
                    </td>
                    <td>
                      {d.discovery_state}
                      <small className="subline">
                        Latest monitored capture {stamp(d.as_of)}
                      </small>
                      {d.stale > 0 && (
                        <small className="subline">
                          {d.stale} pools outside the shared window
                        </small>
                      )}
                    </td>
                    <td>
                      {d.direct_events
                        ? "Authenticated"
                        : d.last_error?.startsWith("CG_")
                          ? "Check pending"
                          : "See pool coverage"}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && (
        <Empty title="Awaiting protocol sampling">
          The directory and observed pools populate after discovery.
        </Empty>
      )}
      {inactive.length > 0 && (
        <details className="protocol-directory">
          <summary>Other discovered protocols ({inactive.length})</summary>
          <p>
            These CoinGecko directory entries have no pool in the current
            monitoring cohort. They are excluded from the comparison above.
          </p>
          <div className="protocol-directory-grid">
            {inactive.map((d) => (
              <Link key={d.id} href={"/markets?dex=" + d.id}>
                {d.name}
              </Link>
            ))}
          </div>
        </details>
      )}
      <SourceFoot>
        Shared one-hour comparison window ending at{" "}
        {stamp(data[0]?.comparison_at)}. One latest record per monitored pool ·
        USD reserve includes both assets · sample shares exclude missing and
        older reserves. Each metric shows its reporting denominator. If that
        window is historical, values are historical observations.
      </SourceFoot>
    </Panel>
  );
}
