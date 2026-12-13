"use client";
import { useState } from "react";
import { money, clock } from "@/domain/display";
type Row = {
  t: string;
  adds: string | null;
  removes: string | null;
  count: number;
};
export function FlowChart({
  data,
  lo,
  hi,
  step,
}: {
  data: Row[];
  lo: string;
  hi: string;
  step: number;
}) {
  const [scale, setScale] = useState("linear");
  const max = Math.max(
      1,
      ...data.flatMap((d) => [Number(d.adds), Number(d.removes)]),
    ),
    start = Math.floor(Date.parse(lo) / (step * 1000)) * step * 1000,
    end = Date.parse(hi);
  const magnitude = (v: number) =>
    scale === "log" ? Math.log1p(v) / Math.log1p(max) : v / max;
  const tickValue = (fraction: number) =>
    scale === "log" ? Math.expm1(Math.log1p(max) * fraction) : max * fraction;
  const left = 87,
    right = 740,
    y = 88,
    height = 69,
    unit = ((step * 1000) / (end - start)) * (right - left);
  const x = (t: number) =>
    left + ((t - start) / (end - start)) * (right - left);
  return (
    <>
      <div className="chart-legend">
        <span>
          <i className="swatch mint" />
          Additions
        </span>
        <span>
          <i className="swatch coral" />
          Removals
        </span>
        <label className="flow-scale">
          Scale{" "}
          <select value={scale} onChange={(e) => setScale(e.target.value)}>
            <option value="linear">Linear</option>
            <option value="log">Log (1 + USD)</option>
          </select>
        </label>
        <small>USD · {step / 3600}H BINS</small>
      </div>
      <svg
        className="flow-chart"
        viewBox="0 0 760 191"
        role="img"
        aria-label={
          "Gross observed additions and removals across " +
          data.length +
          " populated intervals. UTC. Empty intervals have no recorded activity."
        }
      >
        {[1, 0.5, 0, -0.5, -1].map((t) => (
          <g key={t}>
            <line
              x1={left}
              x2={right}
              y1={y - t * height}
              y2={y - t * height}
              className={t === 0 ? "baseline" : "gridline"}
            />
            <text x={left - 9} y={y - t * height + 4} textAnchor="end">
              {t === 0
                ? "$0"
                : (t < 0 ? "−" : "") + money(tickValue(Math.abs(t)), true)}
            </text>
          </g>
        ))}
        {data.map((d) => {
          const px = x(Date.parse(d.t)),
            w = Math.max(2, Math.min(unit * 0.63, right - px));
          return (
            <g key={d.t}>
              <title>
                {[
                  d.t,
                  "Added " + money(d.adds),
                  "Removed " + money(d.removes),
                ].join(" · ")}
              </title>
              {d.adds !== null && (
                <rect
                  x={px}
                  y={y - magnitude(Number(d.adds)) * height}
                  width={w}
                  height={magnitude(Number(d.adds)) * height}
                  rx="1.5"
                  fill="var(--accent)"
                />
              )}
              {d.removes !== null && (
                <rect
                  x={px}
                  y={y + 1}
                  width={w}
                  height={magnitude(Number(d.removes)) * height}
                  rx="1.5"
                  fill="var(--negative)"
                />
              )}
            </g>
          );
        })}
        {[0, 0.25, 0.5, 0.75, 1].map((k) => {
          const t = new Date(start + (end - start) * k).toISOString();
          return (
            <text
              key={k}
              x={x(Date.parse(t))}
              y="181"
              textAnchor={k === 0 ? "start" : k === 1 ? "end" : "middle"}
            >
              {step > 3600 ? t.slice(5, 10) : clock(t)}
            </text>
          );
        })}
      </svg>
      <details className="chart-data">
        <summary>View interval data</summary>
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Interval UTC</th>
                <th>Additions</th>
                <th>Removals</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.t}>
                  <td>{d.t.slice(5, 16).replace("T", " ")}</td>
                  <td>{money(d.adds)}</td>
                  <td>{money(d.removes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
