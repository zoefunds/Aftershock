"use client";
import { useState } from "react";
import type { summarize } from "@/server/study";
import { fmt, horizonLabel, signed } from "@/domain/display";
import { Panel, SourceFoot } from "./ui";
type Results = ReturnType<typeof summarize>;
export function StudyCharts({ summary }: { summary: Results }) {
  const [h, setH] = useState(300);
  const row = summary.find((r) => r.horizon === h) ?? summary[0];
  if (!row) return null;
  const values = row.distribution
    .filter((x): x is string => x !== null)
    .map(Number);
  const max = Math.max(...values, 0),
    min = Math.min(...values, 0),
    x = (v: number) => 52 + ((v - min) / Math.max(1, max - min)) * 598;
  const bounds = summary
    .flatMap((r) => [
      r.paths.treated.q1,
      r.paths.treated.q3,
      r.paths.control.q1,
      r.paths.control.q3,
    ])
    .filter((v): v is string => v !== null && Number(v) > 0)
    .map(Number);
  const lowest = Math.log10(Math.min(...bounds, 100)) - 0.03,
    highest = Math.log10(Math.max(...bounds, 100)) + 0.03,
    y = (v: number) =>
      160 - ((Math.log10(v) - lowest) / (highest - lowest)) * 130;
  const px = (i: number) => 70 + (i + 1) * 110;
  return (
    <div className="stack">
      <Panel title="Matched price response" kicker="Normalized paths">
        <div className="plot-wrap">
          <p className="sub">
            Baseline 100 · logarithmic price axis · median and interquartile
            range. Each horizon uses its own matched sample.
          </p>
          <svg
            className="plot"
            viewBox="0 0 685 210"
            role="img"
            aria-label="Normalized treated and matched-control prices for available horizons, with quartiles and sample sizes. Values are listed below."
          >
            {[lowest, (lowest + highest) / 2, highest].map((v) => (
              <g key={v}>
                <text x="3" y={y(10 ** v) + 4}>
                  {fmt(10 ** v, 1)}
                </text>
                <line
                  className="gridline"
                  x1="66"
                  x2="648"
                  y1={y(10 ** v)}
                  y2={y(10 ** v)}
                />
              </g>
            ))}
            {(["control", "treated"] as const).map((key) => {
              const color = key === "treated" ? "#44e6ba" : "#8daaf2";
              return (
                <g key={key}>
                  {summary.map((r, i) => {
                    const s = r.paths[key];
                    if (!s.median || Number(s.median) <= 0) return null;
                    const prev = i ? summary[i - 1].paths[key].median : "100";
                    return (
                      <g key={i}>
                        {prev && Number(prev) > 0 && (
                          <line
                            x1={i ? px(i - 1) : 70}
                            x2={px(i)}
                            y1={y(+prev)}
                            y2={y(+s.median)}
                            stroke={color}
                            strokeWidth="2"
                          />
                        )}
                        <line
                          x1={px(i)}
                          x2={px(i)}
                          y1={y(+s.q1!)}
                          y2={y(+s.q3!)}
                          stroke={color}
                          opacity=".45"
                          strokeWidth="7"
                        />
                        <circle
                          cx={px(i)}
                          cy={y(+s.median)}
                          r="3.5"
                          fill={color}
                        />
                      </g>
                    );
                  })}
                </g>
              );
            })}
            <text x="70" y="181">
              Event
            </text>
            {summary.map((r, i) => (
              <g key={r.horizon}>
                <text x={px(i)} y="181" textAnchor="middle">
                  {horizonLabel(r.horizon)}
                </text>
                <text x={px(i)} y="198" textAnchor="middle">
                  n={r.paths.n}
                </text>
              </g>
            ))}
          </svg>
          <div className="chart-legend">
            <span className="positive">● Treated pool</span>
            <span style={{ color: "var(--blue)" }}>● Matched controls</span>
          </div>
        </div>
        <SourceFoot>
          Matched controls selected with pre-event features
        </SourceFoot>
      </Panel>
      <Panel
        title="Adjusted return distribution"
        action={
          <label>
            Horizon
            <select value={h} onChange={(e) => setH(+e.target.value)}>
              {summary.map((s) => (
                <option key={s.horizon} value={s.horizon}>
                  {horizonLabel(s.horizon)}
                </option>
              ))}
            </select>
          </label>
        }
      >
        <div className="plot-wrap">
          {values.length ? (
            <>
              <svg
                className="plot"
                viewBox="0 0 685 105"
                role="img"
                aria-label={
                  values.length +
                  " observed peer-adjusted returns; median " +
                  signed(row.peer.median, " pp")
                }
              >
                <line className="baseline" x1="50" x2="652" y1="55" y2="55" />
                <rect
                  x={x(+row.peer.q1!)}
                  y="43"
                  width={Math.max(1, x(+row.peer.q3!) - x(+row.peer.q1!))}
                  height="22"
                  fill="#28594e"
                />
                <line
                  x1={x(+row.peer.median!)}
                  x2={x(+row.peer.median!)}
                  y1="36"
                  y2="72"
                  stroke="var(--accent)"
                  strokeWidth="3"
                />
                {values.map((v, i) => (
                  <circle
                    key={i}
                    cx={x(v)}
                    cy={18 + (i % 3) * 6}
                    r="3"
                    fill="var(--blue)"
                  >
                    <title>{signed(v, " pp")}</title>
                  </circle>
                ))}
                {[min, max].map((v, i) => (
                  <text
                    key={i}
                    x={x(v)}
                    y="89"
                    textAnchor={i ? "end" : "start"}
                  >
                    {signed(v, " pp")}
                  </text>
                ))}
              </svg>
              <p className="sub">
                Median {signed(row.peer.median, " pp")} · IQR{" "}
                {signed(row.peer.q1, " pp")} to {signed(row.peer.q3, " pp")} ·{" "}
                {row.peer.negative}/{row.peer.n} negative.
              </p>
            </>
          ) : (
            <p className="sub">No eligible matched returns at this horizon.</p>
          )}
        </div>
        <SourceFoot>One point per eligible research token</SourceFoot>
      </Panel>
      <Panel title="Horizon results">
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Follow-up</th>
                <th>Raw median</th>
                <th>SOL-adjusted</th>
                <th>Peer-adjusted</th>
                <th>Gross LRR</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((r) => (
                <tr key={r.horizon}>
                  <td>{horizonLabel(r.horizon)}</td>
                  {(
                    [
                      ["raw", "%"],
                      ["sol", " pp"],
                      ["peer", " pp"],
                      ["lrr", "×"],
                    ] as const
                  ).map(([key, u]) => (
                    <td key={key}>
                      {signed(r[key].median, u)}{" "}
                      <small className="muted">n={r[key].n}</small>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceFoot>Missing outcomes retain their own denominators</SourceFoot>
      </Panel>
    </div>
  );
}
