"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  ExternalLink,
} from "lucide-react";
import type { detail, replay } from "@/server/read";
import {
  money,
  stamp,
  short,
  signed,
  horizonLabel,
  fmt,
} from "@/domain/display";
import { Attribution, Badge, Empty, Panel, SourceFoot, Stat } from "./ui";
import type { CrossReplay } from "@/server/cross-replay";
import { CrossPoolReplay } from "./cross-replay";
import { ReplayFlow } from "./replay-flow";
import { CopyAction } from "./actions";
const Chart = dynamic(() => import("./candles"), {
  ssr: false,
  loading: () => <div className="chart-host">Loading price history…</div>,
});
type Replay = NonNullable<Awaited<ReturnType<typeof replay>>>;
const reasonText: Record<string, string> = {
  PRICE_ALIGNMENT_UNAVAILABLE:
    "A closed pool price is missing near the baseline or outcome.",
  BENCHMARK_RESOLUTION:
    "The available SOL price observations do not support this interval.",
  HORIZON_PENDING: "The outcome window has not closed.",
  FEWER_THAN_THREE_CONTROLS:
    "Fewer than three comparable pools met the matching criteria.",
  FEWER_THAN_THREE_CLEAN_CONTROLS:
    "Fewer than three matched peers had eligible outcomes.",
  CONTROL_OUTCOME_COVERAGE: "The matched control outcomes are incomplete.",
  PRE_EVENT_RESERVE_UNAVAILABLE:
    "A positive reserve snapshot from the ten minutes before the event is missing.",
  LIQUIDITY_COVERAGE_OR_VALUE:
    "The event window or its USD values are incomplete.",
  VALUE_CONSISTENCY:
    "The reported removal exceeds the measured pre-event reserve.",
};
function explainMetric(reason: string | null | undefined, fallback: string) {
  return reason
    ? (reasonText[reason] ?? "Required observations are incomplete.")
    : fallback;
}
type Detail = NonNullable<Awaited<ReturnType<typeof detail>>>;
const time = (s: string) => Math.floor(Date.parse(s) / 1000);
export function ReplayDesk({
  data,
  record,
  windowName,
  comparison,
  valuationStatus,
}: {
  data: Replay;
  record: Detail;
  windowName: string;
  comparison: CrossReplay;
  valuationStatus: string;
}) {
  const params = useSearchParams();
  const { event: e } = record;
  const lo = time(data.lo),
    hi = time(data.hi),
    t0 = time(data.t0);
  const [range, setRange] = useState<[number, number]>([lo, hi]);
  const windowHref = (w: string) => {
    const next = new URLSearchParams(params.toString());
    next.set("window", w);
    return "?" + next.toString();
  };
  const [cursor, setCursor] = useState(t0),
    [playing, play] = useState(false),
    [speed, setSpeed] = useState(1),
    [tab, setTab] = useState("Timeline"),
    [selected, select] = useState(data.trigger),
    [benchmark, showBenchmark] = useState(false),
    [horizon, setHorizon] = useState(1800);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      const t = Math.min(cursor + 60 * speed, hi);
      setCursor(t);
      if (t >= hi) play(false);
    }, 400);
    const hide = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [playing, speed, hi, cursor]);

  const move = (t: number) => {
    play(false);
    setCursor(Math.max(lo, Math.min(hi, t)));
  };
  const jump = (id: string) => {
    const marker = data.markers.find((m) => m.id === id);
    if (marker) {
      select(id);
      move(time(marker.time));
      setTab("Timeline");
    }
  };
  const steps = [...new Set(data.markers.map((m) => time(m.time)))];
  const active = data.markers.find((m) => m.id === selected);
  const present = data.candles.filter((b) => b.time + 300 <= cursor).at(-1),
    observed = data.markers.filter((m) => time(m.time) <= cursor);
  const m = record.metrics.find((m) => m.horizon === horizon);
  return (
    <>
      <div className="detail-grid">
        <Panel
          kicker="Historical reconstruction"
          title="Event replay"
          action={<Badge>5m candles</Badge>}
        >
          <div className="replay-body" ref={ref}>
            <div className="inline-actions">
              <span className="muted">Follow-up</span>
              <div className="period">
                {["30m", "1h", "6h", "24h"].map((w) => (
                  <Link
                    key={w}
                    className={w === windowName ? "selected" : ""}
                    href={windowHref(w)}
                  >
                    {w}
                  </Link>
                ))}
              </div>
            </div>
            {data.candles.length ? (
              <Chart
                data={data}
                cursor={cursor}
                benchmark={benchmark}
                onRange={setRange}
                onSelect={(t) => {
                  const nearest = data.markers.reduce<typeof active>(
                    (best, m) =>
                      !best ||
                      Math.abs(time(m.time) - t) < Math.abs(time(best.time) - t)
                        ? m
                        : best,
                    undefined,
                  );
                  if (nearest && Math.abs(time(nearest.time) - t) <= 300)
                    jump(nearest.id);
                  else move(t);
                }}
              />
            ) : (
              <Empty title="Price history unavailable">
                The source returned no eligible closed candles in this window.
              </Empty>
            )}
            <div className="replay-readout">
              <span>
                {new Date(cursor * 1000).toISOString().slice(11, 19)} UTC
              </span>
              <span>Last close {money(present?.close)}</span>
              <span>
                {present
                  ? stamp(new Date((present.time + 300) * 1000).toISOString())
                  : "No closed candle yet"}
              </span>
            </div>
            <ReplayFlow data={data} cursor={cursor} />
            <div className="controls">
              <input
                aria-label="Historical playhead"
                type="range"
                min={lo}
                max={hi}
                value={cursor}
                onChange={(ev) => move(+ev.target.value)}
              />
              <button
                className="primary"
                onClick={() => {
                  if (cursor === hi) setCursor(lo);
                  play(!playing);
                }}
              >
                {playing ? <Pause size={15} /> : <Play size={15} />}{" "}
                {playing ? "Pause" : "Play"}
              </button>
              <button
                aria-label="Previous observation"
                onClick={() =>
                  move(steps.filter((t) => t < cursor).at(-1) ?? lo)
                }
              >
                <SkipBack size={15} />
              </button>
              <button
                aria-label="Next observation"
                onClick={() => move(steps.find((t) => t > cursor) ?? hi)}
              >
                <SkipForward size={15} />
              </button>
              <button aria-label="Restart replay" onClick={() => move(lo)}>
                <RotateCcw size={15} />
              </button>
              <select
                aria-label="Replay speed"
                value={speed}
                onChange={(ev) => setSpeed(+ev.target.value)}
              >
                {[1, 2, 4].map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
              <button
                aria-pressed={benchmark}
                onClick={() => showBenchmark(!benchmark)}
              >
                SOL overlay {benchmark ? "on" : "off"}
              </button>
              <button
                onClick={() =>
                  ref.current
                    ?.querySelector(".chart-host")
                    ?.dispatchEvent(new Event("chart-reset"))
                }
              >
                Reset zoom
              </button>
            </div>
            <details className="chart-data">
              <summary>
                Closed price observations (
                {data.candles.filter((b) => b.time + 300 <= cursor).length})
              </summary>
              <div className="table-scroll" tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      <th>Close UTC</th>
                      <th>Close · USD</th>
                      <th>Volume · USD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.candles
                      .filter((b) => b.time + 300 <= cursor)
                      .map((b) => (
                        <tr key={b.time}>
                          <td>
                            {stamp(
                              new Date((b.time + 300) * 1000).toISOString(),
                            )}
                          </td>
                          <td>{money(b.close)}</td>
                          <td>{money(b.volume)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
          <SourceFoot>
            Historical time · 1h pre-event · no interpolation
          </SourceFoot>
        </Panel>
        <Panel kicker="Source inspection" title="Evidence desk">
          <div className="tabs">
            {["Timeline", "RPC", "Math", "Limits"].map((t) => (
              <button
                key={t}
                aria-pressed={t === tab}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="content evidence">
            {tab === "Timeline" && (
              <>
                <p className="sub">
                  {observed.length} markers through playhead. Select an
                  observation to inspect its source.
                </p>
                <ul className="timeline-list">
                  {data.markers.map((v) => (
                    <li key={v.id}>
                      <button
                        aria-pressed={v.id === selected}
                        onClick={() => jump(v.id)}
                      >
                        <span>
                          {v.time.slice(11, 19)} · {v.kind}
                        </span>
                        <b>{money(v.usd, true)}</b>
                      </button>
                    </li>
                  ))}
                </ul>
                {active && (
                  <p className="sub break">
                    Source <code>{active.source}</code>
                    <br />
                    <a
                      className="data-link"
                      href={
                        "https://explorer.solana.com/tx/" + active.signature
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      Inspect transaction ↗
                    </a>
                  </p>
                )}
              </>
            )}
            {tab === "RPC" && (
              <>
                <Badge>{e.rpc_status.replaceAll("_", " ")}</Badge>
                <dl className="meta-list">
                  {[
                    ["Pool association", e.association],
                    ["Event semantics", e.semantic],
                    ["Slot", e.slot ?? "Unavailable"],
                    ["Block time", stamp(e.block_time)],
                    ["Fetched", stamp(e.retrieved_at)],
                    [
                      "Token balances",
                      e.token_balances_checked_at
                        ? `${e.token_balance_count} changed accounts checked · ${stamp(e.token_balances_checked_at)}`
                        : "Awaiting receipt balance check",
                    ],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                {Array.isArray(e.decoded) && e.decoded.length > 0 && (
                  <details>
                    <summary>
                      Decoded liquidity instructions ({e.decoded.length})
                    </summary>
                    {e.decoded.map(
                      (
                        d: {
                          name: string;
                          program: string;
                          version: string;
                          direction: boolean;
                        },
                        i: number,
                      ) => (
                        <p key={i}>
                          <b>{d.name}</b> ·{" "}
                          <a
                            href={
                              "https://explorer.solana.com/address/" + d.program
                            }
                          >
                            Program ↗
                          </a>{" "}
                          · {d.version}
                          <br />
                          {d.direction
                            ? "Both vault balances support the net transaction direction."
                            : "Net vault direction is inconclusive."}
                        </p>
                      ),
                    )}
                  </details>
                )}
                {Array.isArray(e.token_deltas) && e.token_deltas.length > 0 && (
                  <details>
                    <summary>
                      Token-account balance changes ({e.token_balance_count})
                    </summary>
                    <p className="sub">
                      Exact net changes in raw token units from the finalized
                      transaction. The largest 20 are shown. A balance change
                      alone does not identify a transfer or its purpose.
                    </p>
                    {e.token_deltas.map(
                      (
                        d: {
                          account: string;
                          mint: string;
                          owner: string;
                          delta: string;
                          decimals: number;
                          version: string;
                        },
                        i: number,
                      ) => (
                        <p className="sub" key={d.account + d.mint + i}>
                          <a
                            href={
                              "https://explorer.solana.com/address/" + d.account
                            }
                          >
                            Account {short(d.account)} ↗
                          </a>{" "}
                          · Mint {short(d.mint)} · Owner {short(d.owner)}
                          <br />
                          {d.delta.startsWith("-") ? "" : "+"}
                          {d.delta} raw units · {d.decimals} decimals ·{" "}
                          {d.version}
                        </p>
                      ),
                    )}
                  </details>
                )}
                <p className="sub">
                  RPC checks the signature, transaction outcome, account list
                  and available token balances. Event type and USD value come
                  from CoinGecko.
                </p>
                <a
                  className="text-action"
                  href={"https://explorer.solana.com/tx/" + e.signature}
                  target="_blank"
                  rel="noreferrer"
                >
                  Solana Explorer <ExternalLink size={13} />
                </a>
                <CopyAction value={e.signature} label="Copy signature" />
              </>
            )}
            {tab === "Math" && (
              <>
                <p className="sub">
                  Provider-reported withdrawal numerator {money(e.usd)}
                  {valuationStatus === "Flagged"
                    ? " · flagged by the independent USD screen."
                    : "."}{" "}
                  Return uses completed bars at or before each target.
                </p>
                {m && (
                  <dl className="meta-list">
                    <div>
                      <dt>Baseline USD</dt>
                      <dd>{money(m.inputs.pre?.p)}</dd>
                    </div>
                    <div>
                      <dt>Follow-up USD</dt>
                      <dd>{money(m.inputs.post?.p)}</dd>
                    </div>
                    <div>
                      <dt>Historical reserve</dt>
                      <dd>{money(m.inputs.reserve.at(-1)?.reserve)}</dd>
                    </div>
                  </dl>
                )}
                <Link className="text-action" href="/methodology">
                  Calculation methods →
                </Link>
              </>
            )}
            {tab === "Limits" && (
              <>
                <p className="sub">
                  Reserves require a strictly pre-event snapshot. Up to 100
                  observed trades appear as markers. Same-second ordering is
                  ambiguous. RPC account presence does not establish the
                  withdrawal’s value or intent.
                </p>
                {record.coverage.map((w, i) => (
                  <p className="notice" key={i}>
                    {w.kind} · {w.status} {w.reason && "· " + w.reason}
                  </p>
                ))}
              </>
            )}
          </div>
        </Panel>
      </div>
      <Panel
        kicker="Comparative event study"
        title="Market response"
        action={
          <label>
            Horizon
            <select
              value={horizon}
              onChange={(ev) => setHorizon(+ev.target.value)}
            >
              {[300, 1800, 3600, 21600, 86400].map((h) => (
                <option value={h} key={h}>
                  {horizonLabel(h)}
                </option>
              ))}
            </select>
          </label>
        }
      >
        {m ? (
          <div className="content">
            <div className="stats">
              <Stat
                label="Pool return"
                value={signed(m.raw.value)}
                hint={explainMetric(m.raw.reason, "Closed USD prices")}
              />
              <Stat
                label="Relative to SOL"
                value={signed(m.solAdjusted.value, " pp")}
                hint={explainMetric(
                  m.solAdjusted.reason,
                  "Pool minus SOL return",
                )}
              />
              <Stat
                label="Relative to peers"
                value={signed(m.peer.value, " pp")}
                hint={explainMetric(m.peer.reason, "Median matched control")}
              />
              <Stat
                label="Evidence coverage"
                value={m.coverage.passed + "/" + m.coverage.applicable}
                hint="Applicable checks passed"
              />
            </div>
            {[m.raw, m.solAdjusted, m.peer].some((value) => value.reason) && (
              <details>
                <summary>Metric eligibility codes</summary>
                <p>
                  {[
                    ...new Set(
                      [
                        m.raw.reason,
                        m.solAdjusted.reason,
                        m.peer.reason,
                      ].filter(Boolean),
                    ),
                  ].join(" · ")}
                </p>
              </details>
            )}
            <p className="sub">
              {m.matchingMode} matching · {m.controls.length} selected controls
              · calculation cutoff {stamp(m.asOf)}. Event occurred {stamp(e.t0)}
              .
            </p>
            <div className="table-scroll" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th>Control pool</th>
                    <th>Distance</th>
                    <th>Return</th>
                    <th>Later shock</th>
                  </tr>
                </thead>
                <tbody>
                  {m.controls.map((p) => (
                    <tr key={p.pool}>
                      <td>
                        <Link href={"/pools/" + p.pool}>{short(p.pool)}</Link>
                      </td>
                      <td>{fmt(p.distance, 3)}</td>
                      <td>{signed(p.raw.value)}</td>
                      <td>
                        {p.subsequentShock ? "Observed" : "None observed"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <details>
              <summary>
                Coverage, replenishment and trading concentration
              </summary>
              <dl className="meta-list">
                {Object.entries(m.coverage.checks).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
                <div>
                  <dt>Gross replenishment ratio</dt>
                  <dd>{m.lrr.value ?? m.lrr.reason}</dd>
                </div>
                <div>
                  <dt>Observed address HHI</dt>
                  <dd>
                    {fmt(m.trading.hhi.value, 4)} · {m.trading.hhi.status}
                  </dd>
                </div>
                <div>
                  <dt>Eligible observed trades</dt>
                  <dd>
                    {m.trading.count} · {m.trading.addresses} addresses
                  </dd>
                </div>
              </dl>
            </details>
          </div>
        ) : (
          <Empty title="Enrichment pending">
            Comparison appears after the worker collects the necessary history.
          </Empty>
        )}
        <SourceFoot>Observational comparison · methodology 1.0.0</SourceFoot>
      </Panel>
      <CrossPoolReplay data={comparison} cursor={cursor} range={range} />
      <p className="footnote">
        Transaction evidence via Solana mainnet RPC and Explorer.{" "}
        <Attribution />
      </p>
    </>
  );
}
