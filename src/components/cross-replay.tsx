"use client";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { CrossReplay } from "@/server/cross-replay";
import { Panel, Empty, SourceFoot } from "./ui";
import { fmt, money, stamp, short } from "@/domain/display";
import { crossPoolResponses } from "@/domain/cross-pool-response";
const palette = [
  "#44e6ba",
  "#ffbd75",
  "#8faefc",
  "#e69ed9",
  "#d2db83",
  "#90d5ec",
];
export function CrossPoolReplay({
  data,
  cursor,
  range,
}: {
  data: CrossReplay;
  cursor: number;
  range: [number, number];
}) {
  const params = useSearchParams();
  const selected = params.has("peers")
    ? (params.get("peers") || "")
        .split(",")
        .slice(0, 70)
        .filter((a) => data.pools.some((p) => p.address === a))
    : data.pools.slice(0, 5).map((p) => p.address);
  const mode = params.get("compare") === "reserve" ? "reserve" : "price",
    venue = params.get("venue") || "",
    showSol = params.get("sol") !== "off";
  function update(key: string, value: string) {
    const url = new URL(window.location.href);
    url.searchParams.set(key, value);
    window.history.replaceState(null, "", url);
  }
  const from = Math.max(data.lo, range[0]),
    to = Math.min(data.hi, range[1]);
  const visible = data.pools.filter(
    (p) => selected.includes(p.address) && (!venue || p.dex === venue),
  );
  const responses = crossPoolResponses(
    visible,
    data.bars,
    data.sol,
    data.t0,
    cursor,
  );
  const series = visible.map((p) => ({
    key: p.address,
    name: p.name + " · " + p.dex,
    points: (mode === "price" ? data.bars : data.reserves).filter(
      (b) => b.pool === p.address,
    ),
  }));
  if (mode === "price" && showSol)
    series.push({
      key: "sol",
      name: "SOL / USD",
      points: data.sol.map((x) => ({ ...x, pool: "sol" })),
    });
  const drawn = series.map((s) => {
    const baseline = s.points
      .filter((b) => b.t <= data.t0 && data.t0 - b.t <= 600)
      .at(-1);
    return {
      ...s,
      points: s.points
        .filter((b) => b.t <= cursor && b.t >= from && b.t <= to)
        .flatMap((b) =>
          mode === "reserve"
            ? [{ t: b.t, y: Number(b.value) }]
            : baseline && baseline.t <= cursor && Number(baseline.value) > 0
              ? [
                  {
                    t: b.t,
                    y: 100 * (Number(b.value) / Number(baseline.value) - 1),
                  },
                ]
              : [],
        ),
    };
  });
  const ys = drawn.flatMap((s) => s.points.map((b) => b.y));
  const min = Math.min(0, ...ys),
    max = Math.max(0, ...ys),
    x = (t: number) => 62 + (735 * (t - from)) / Math.max(1, to - from),
    y = (v: number) => 157 - (128 * (v - min)) / (max - min || 1);
  const items = data.markers.filter(
    (m) =>
      Date.parse(m.t) >= from * 1000 &&
      Date.parse(m.t) <= Math.min(cursor, to) * 1000 &&
      visible.some((p) => p.address === m.pool),
  );
  return (
    <Panel kicker="Shared token evidence" title="Cross-pool replay">
      <div className="content">
        <div className="filters">
          <label>
            Visible protocol
            <select
              value={venue}
              onChange={(e) => update("venue", e.target.value)}
            >
              <option value="">All protocols</option>
              {Array.from(new Set(data.pools.map((p) => p.dex))).map((id) => (
                <option key={id}>{id}</option>
              ))}
            </select>
          </label>
          <label>
            Comparison
            <select
              value={mode}
              onChange={(e) => update("compare", e.target.value)}
            >
              <option value="price">Price response · %</option>
              <option value="reserve">Observed pool reserve · USD</option>
            </select>
          </label>
          {mode === "price" && (
            <label>
              <input
                type="checkbox"
                checked={showSol}
                onChange={(e) => update("sol", e.target.checked ? "on" : "off")}
              />{" "}
              SOL benchmark
            </label>
          )}
        </div>
        <details>
          <summary>Select pools ({visible.length} displayed)</summary>
          <div className="registry-list">
            {data.pools
              .filter((p) => !venue || p.dex === venue)
              .map((p) => (
                <label key={p.address}>
                  <input
                    type="checkbox"
                    checked={selected.includes(p.address)}
                    onChange={(e) =>
                      update(
                        "peers",
                        (e.target.checked
                          ? [...selected, p.address]
                          : selected.filter((x) => x !== p.address)
                        ).join(","),
                      )
                    }
                  />{" "}
                  {p.name} · {p.dex} · {short(p.address)}
                </label>
              ))}
          </div>
        </details>
        {ys.length ? (
          <div
            className="cross-chart-scroll"
            role="region"
            aria-label="Scrollable cross-pool price and reserve chart"
            tabIndex={0}
          >
            <svg
              viewBox="0 0 820 189"
              className="cross-chart"
              role="img"
              aria-label={
                mode === "price"
                  ? "Synchronized returns relative to pre-event closes"
                  : "Recorded reserves across the selected pools"
              }
            >
              {[min, (min + max) / 2, max].map((v, i) => (
                <g key={i}>
                  <line x1="62" x2="798" y1={y(v)} y2={y(v)} stroke="#344254" />
                  <text x="2" y={y(v)}>
                    {mode === "reserve" ? money(v, true) : fmt(v, 2) + "%"}
                  </text>
                </g>
              ))}
              {data.t0 >= from && data.t0 <= to && (
                <g>
                  <line
                    x1={x(data.t0)}
                    x2={x(data.t0)}
                    y1="12"
                    y2="162"
                    stroke="#94a9ba"
                    strokeDasharray="3 4"
                  />
                  <text x={x(data.t0) + 4} y="12">
                    Event
                  </text>
                </g>
              )}
              {drawn.map((s, i) => (
                <g key={s.key} fill={palette[i % palette.length]}>
                  {s.points.map((b, j) => (
                    <g key={b.t}>
                      {j > 0 &&
                        b.t - s.points[j - 1].t <=
                          (mode === "price" ? 600 : 1800) && (
                          <line
                            x1={x(s.points[j - 1].t)}
                            x2={x(b.t)}
                            y1={y(s.points[j - 1].y)}
                            y2={y(b.y)}
                            stroke={palette[i % palette.length]}
                          />
                        )}
                      <circle cx={x(b.t)} cy={y(b.y)} r="2">
                        <title>
                          {s.name +
                            " · " +
                            stamp(new Date(b.t * 1000).toISOString()) +
                            " · " +
                            fmt(b.y)}
                        </title>
                      </circle>
                    </g>
                  ))}
                </g>
              ))}
              <text x="62" y="183">
                {new Date(from * 1000).toISOString().slice(11, 16) + " UTC"}
              </text>
              <text x="753" y="183">
                {new Date(to * 1000).toISOString().slice(11, 16)}
              </text>
            </svg>
          </div>
        ) : (
          <Empty title="No aligned observations">
            Select another pool or metric. Price comparison requires a closed
            observation within ten minutes before the event.
          </Empty>
        )}
        <div className="market-links">
          {drawn.map((s, i) => (
            <span
              className="chip"
              key={s.key}
              style={{ borderLeft: "3px solid " + palette[i % palette.length] }}
            >
              {s.name} · {s.points.length} observations
            </span>
          ))}
        </div>
        {mode === "price" && (
          <details className="response-details">
            <summary>
              Measured pool responses through playhead (
              {
                responses.observations.filter(
                  (item) => item.status === "Measured",
                ).length
              }
              /{visible.length})
            </summary>
            <p className="muted">
              Each return compares the latest closed USD price within ten
              minutes before the event with the latest closed USD price within
              ten minutes of the playhead. The SOL-adjusted figure subtracts the
              SOL return in percentage points. Shared timing or token exposure
              does not establish causation.
            </p>
            {!visible.length && (
              <p className="muted">
                Select at least one pool to inspect its response.
              </p>
            )}
            <div className="response-grid">
              {responses.observations.map((item) => (
                <section className="response-card" key={item.address}>
                  <div className="response-card-head">
                    <Link href={"/pools/" + item.address}>{item.name}</Link>
                    <span className="muted">{item.dex}</span>
                  </div>
                  <strong>
                    {item.percent === null
                      ? item.status
                      : (Number(item.percent) >= 0 ? "+" : "") +
                        fmt(item.percent, 2) +
                        "%"}
                  </strong>
                  {item.percent !== null && (
                    <span className="muted">
                      SOL-adjusted:{" "}
                      {item.adjusted === null
                        ? "benchmark unavailable"
                        : (Number(item.adjusted) >= 0 ? "+" : "") +
                          fmt(item.adjusted, 2) +
                          " pp"}
                    </span>
                  )}
                  {item.baseline && (
                    <small>
                      Baseline{" "}
                      {stamp(new Date(item.baseline.t * 1000).toISOString())} ·
                      CoinGecko {item.baseline.source}
                    </small>
                  )}
                  {item.outcome && (
                    <small>
                      Playhead close{" "}
                      {stamp(new Date(item.outcome.t * 1000).toISOString())} ·
                      CoinGecko {item.outcome.source}
                    </small>
                  )}
                </section>
              ))}
            </div>
          </details>
        )}
        <details>
          <summary>View comparison observations</summary>
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Series</th>
                  <th>Observation UTC</th>
                  <th>
                    {mode === "price"
                      ? "Return from baseline (%)"
                      : "Provider reserve (USD)"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {drawn.flatMap((s) =>
                  s.points.map((b) => (
                    <tr key={s.key + ":" + b.t}>
                      <td>{s.name}</td>
                      <td>{stamp(new Date(b.t * 1000).toISOString())}</td>
                      <td>{mode === "price" ? fmt(b.y, 6) : money(b.y)}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        </details>
        <details>
          <summary>
            Aligned trade and liquidity evidence ({items.length})
          </summary>
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {["UTC", "Pool", "Observation", "USD", "Transaction"].map(
                    (h) => (
                      <th key={h}>{h}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {items.map((m, i) => (
                  <tr key={i}>
                    <td>{stamp(m.t)}</td>
                    <td>
                      <Link href={"/pools/" + m.pool}>{short(m.pool)}</Link>
                    </td>
                    <td>{m.kind}</td>
                    <td>{money(m.usd)}</td>
                    <td>
                      <a href={"https://explorer.solana.com/tx/" + m.signature}>
                        Inspect ↗
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
      <SourceFoot>
        Observations through the replay playhead at{" "}
        {stamp(new Date(cursor * 1000).toISOString())}. Each price series uses
        its own latest eligible pre-event close. Marked reserve changes can
        reflect repricing. Timeline includes up to 100 recent liquidity
        observations and 30 largest collected trades in the window.
      </SourceFoot>
    </Panel>
  );
}
