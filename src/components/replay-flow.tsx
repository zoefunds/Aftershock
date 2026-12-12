import { money } from "@/domain/display";
import type { replay } from "@/server/read";
type Window = NonNullable<Awaited<ReturnType<typeof replay>>>;
export function ReplayFlow({ data, cursor }: { data: Window; cursor: number }) {
  const lo = Date.parse(data.lo) / 1000,
    hi = Date.parse(data.hi) / 1000;
  const x = (t: number) => 16 + ((t - lo) / Math.max(1, hi - lo)) * 560;
  const flows = data.markers.filter(
    (m) => m.kind !== "trade" && m.usd !== null,
  );
  const maximum = Math.max(1, ...flows.map((m) => Number(m.usd)));
  const measured = data.reserves.filter(
    (s) => Date.parse(s.t) / 1000 <= cursor,
  );
  const shown = flows.filter((m) => Date.parse(m.time) / 1000 <= cursor);
  return (
    <div className="replay-flow">
      <div className="chart-legend">
        <span>Observed liquidity flow</span>
        <small>Event USD</small>
      </div>
      <svg
        viewBox="0 0 596 58"
        className="plot"
        role="img"
        aria-label={
          shown.length + " observed additions or removals through the playhead"
        }
      >
        <line x1="14" x2="580" y1="28" y2="28" className="baseline" />
        {shown.map((f) => {
          const height = (Number(f.usd) / maximum) * 23;
          return (
            <rect
              key={f.id}
              x={x(Date.parse(f.time) / 1000)}
              y={f.kind === "add" ? 28 - height : 29}
              width="4"
              height={height}
              fill={f.kind === "add" ? "var(--accent)" : "var(--negative)"}
            >
              <title>{f.kind + " " + money(f.usd) + " at " + f.time}</title>
            </rect>
          );
        })}
        <line
          x1={x(cursor)}
          x2={x(cursor)}
          y1="3"
          y2="54"
          stroke="var(--amber)"
          strokeDasharray="2 3"
        />
      </svg>
      <span className="sub">
        {measured.length
          ? "Latest measured reserve " +
            money(measured.at(-1)!.reserve) +
            " at " +
            measured.at(-1)!.t
          : "No reserve snapshot observed through this playhead."}
      </span>
    </div>
  );
}
