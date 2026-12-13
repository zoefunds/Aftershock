import { Panel, SourceFoot } from "./ui";
import { stamp, money } from "@/domain/display";
import type { poolPriceHistory } from "@/server/pool-history";
export function PoolPrice({
  history,
}: {
  history: Awaited<ReturnType<typeof poolPriceHistory>>;
}) {
  const points = history.points;
  const times = points.map((p) => Date.parse(p.t) / 1000),
    values = points.map((p) => Number(p.value));
  const low = Math.min(...values),
    high = Math.max(...values),
    start = times[0],
    end = times.at(-1) ?? start;
  const x = (i: number) =>
      76 + ((times[i] - start) * 610) / Math.max(1, end - start),
    y = (v: number) =>
      high === low ? 77 : 134 - ((v - low) * 108) / (high - low);
  const gap = history.interval ? history.interval * 1.02 : 1800;
  const path = points
    .map(
      (p, i) =>
        (i && times[i] - times[i - 1] <= gap ? "L" : "M") +
        x(i).toFixed(2) +
        " " +
        y(Number(p.value)).toFixed(2),
    )
    .join(" ");
  return (
    <Panel kicker="Price history · past seven days" title={history.label}>
      {points.length > 1 ? (
        <div className="plot-wrap">
          <svg
            viewBox="0 0 720 175"
            className="plot"
            role="img"
            aria-label={
              history.label +
              " from " +
              stamp(points[0].t) +
              " to " +
              stamp(points.at(-1)!.t)
            }
          >
            {[...new Set([low, high])].map((v) => (
              <g key={v}>
                <line
                  x1="75"
                  x2="690"
                  y1={y(v)}
                  y2={y(v)}
                  stroke="var(--border)"
                />
                <text x="2" y={y(v) - 3}>
                  {money(v)}
                </text>
              </g>
            ))}
            <path
              d={path}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.8"
            />
            {points.map((p, i) => (
              <circle
                key={p.t}
                cx={x(i)}
                cy={y(values[i])}
                r={points.length < 12 ? 2.8 : 1.3}
                fill="var(--accent)"
              >
                <title>{stamp(p.t) + " · " + money(p.value)}</title>
              </circle>
            ))}
            <text x="75" y="163">
              {stamp(points[0].t)}
            </text>
            <text textAnchor="end" x="688" y="163">
              {stamp(points.at(-1)!.t)}
            </text>
          </svg>
          <p className="sub">
            {points.length} {history.source} · gaps stay visible.
          </p>
        </div>
      ) : (
        <div className="content">
          {points.length === 1 ? (
            <>
              <strong className="stat-value">{money(points[0].value)}</strong>
              <p>
                One {history.interval ? "closed observation" : "provider quote"}{" "}
                at {stamp(points[0].t)}. A trend requires a second price.
              </p>
            </>
          ) : (
            <p>
              {history.state === "no_observations"
                ? "CoinGecko returned no closed hourly prices during this window."
                : history.state === "degraded"
                  ? "The historical price request is temporarily unavailable."
                  : "Awaiting a priced observation from CoinGecko."}
            </p>
          )}
        </div>
      )}
      {points.length > 0 && (
        <details className="chart-data">
          <summary>Inspect recent price observations</summary>
          <div className="table-scroll" tabIndex={0}>
            <table>
              <caption>
                Latest {Math.min(10, points.length)} observations in this chart
              </caption>
              <thead>
                <tr>
                  <th>UTC</th>
                  <th>USD price</th>
                  <th>Source record</th>
                </tr>
              </thead>
              <tbody>
                {points
                  .slice(-10)
                  .reverse()
                  .map((p) => (
                    <tr key={p.t}>
                      <td>{stamp(p.t)}</td>
                      <td>{p.value}</td>
                      <td>
                        <code>{p.source_id}</code>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <SourceFoot>
        {history.interval
          ? "Closed USD candles for the pool’s base mint."
          : "Snapshot prices are marked at capture time."}
      </SourceFoot>
    </Panel>
  );
}
