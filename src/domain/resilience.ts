import Decimal from "decimal.js";

const N = Decimal.clone({ precision: 32, rounding: Decimal.ROUND_HALF_UP });
export const minimumResilienceSample = 5;
export type Close = { end: number; close: string; source: string };
export type ResilienceEvent = {
  id: string;
  pool: string;
  mint: string;
  quote: string;
  dex: string;
  name: string;
  t0: string;
  created: string | null;
  source: string;
  signature: string;
  withdrawal: string;
  eventCount: number;
  reserve: string | null;
  cap: string | null;
  snapshotSource: string | null;
  sol: string | null;
  peer: string | null;
  lwi: string | null;
  lrr: string | null;
  hhi: string | null;
  trades: number | null;
  subsequentReserve: string | null;
  subsequentSource: string | null;
  benchmarkSources: string[];
  closes: Close[];
};
function pathRisk(closes: Close[]) {
  let squares = new N(0);
  for (let i = 1; i < closes.length; i++) {
    const change = new N(closes[i].close).div(closes[i - 1].close).ln();
    squares = squares.plus(change.pow(2));
  }
  return squares.sqrt().mul(100);
}
function continuous(bars: Close[], end: number, count: number) {
  return (
    bars.length === count &&
    bars.every(
      (b, i) => b.end === end - 300 * (count - 1 - i) && new N(b.close).gt(0),
    )
  );
}
function observation(e: ResilienceEvent) {
  const t = Date.parse(e.t0) / 1000,
    anchor = Math.floor(t / 300) * 300;
  const sorted = e.closes.slice().sort((a, b) => a.end - b.end);
  const before = sorted.filter((b) => b.end > anchor - 3600 && b.end <= anchor);
  const following = sorted.filter(
    (b) => b.end > anchor && b.end <= anchor + 1800,
  );
  const preRisk = continuous(before, anchor, 12)
    ? pathRisk(before).toString()
    : null;
  const baseline = before.at(-1);
  const fullPath =
    baseline?.end === anchor && continuous(following, anchor + 1800, 6);
  let recovery: string = "Missing price path",
    minutes: string | null = null,
    volatility: string | null = null;
  if (fullPath) {
    volatility = pathRisk([baseline, ...following]).toString();
    const dip = following.findIndex((b) => new N(b.close).lt(baseline.close));
    const regained =
      dip < 0
        ? null
        : following
            .slice(dip + 1)
            .find((b) => new N(b.close).gte(baseline.close));
    recovery =
      dip < 0
        ? "No observed decline"
        : regained
          ? "Recovered"
          : "Still below baseline at cutoff";
    if (regained) minutes = new N(regained.end - t).div(60).toString();
  }
  const reserveChange =
    e.reserve && new N(e.reserve).gt(0) && e.subsequentReserve != null
      ? new N(e.subsequentReserve).div(e.reserve).minus(1).mul(100).toString()
      : null;
  const age = e.created
    ? (Date.parse(e.t0) - Date.parse(e.created)) / 86400000
    : null;
  return {
    ...e,
    preRisk,
    age: age !== null && age >= 0 ? age : null,
    volatility,
    recovery,
    minutes,
    reserveChange,
  };
}
type Observed = ReturnType<typeof observation>;
const measures = [
  "sol",
  "peer",
  "lwi",
  "lrr",
  "hhi",
  "trades",
  "volatility",
  "minutes",
  "reserveChange",
] as const;
type Measure = (typeof measures)[number];
function distribution(values: (string | number)[]) {
  const sorted = values.map((v) => new N(v)).sort((a, b) => a.cmp(b)),
    n = sorted.length;
  const median =
    n < minimumResilienceSample
      ? null
      : sorted[Math.floor((n - 1) / 2)]
          .plus(sorted[Math.floor(n / 2)])
          .div(2)
          .toString();
  return { n, median };
}
function distance(a: Observed, b: Observed) {
  if (
    a.quote !== b.quote ||
    Math.abs(Date.parse(a.t0) - Date.parse(b.t0)) > 86400000 ||
    a.sol === null ||
    b.sol === null ||
    a.age === null ||
    b.age === null ||
    a.preRisk === null ||
    b.preRisk === null ||
    !a.reserve ||
    !b.reserve ||
    !a.lwi ||
    !b.lwi
  )
    return null;
  const ratio = (x: number, y: number) =>
    x > 0 && y > 0 ? Math.abs(Math.log(x / y)) : Infinity;
  const differences = [
    ratio(a.age + 1, b.age + 1),
    ratio(+a.reserve, +b.reserve),
    ratio(+a.lwi, +b.lwi),
    Math.abs(+a.preRisk - +b.preRisk) / 2,
  ];
  if (
    differences[0] > Math.log(3) ||
    differences[1] > Math.log(2) ||
    differences[2] > Math.log(2) ||
    differences[3] > 1
  )
    return null;
  if (a.cap !== null && b.cap !== null) {
    const cap = ratio(+a.cap, +b.cap);
    if (cap > Math.log(2)) return null;
    differences.push(cap);
  }
  return Math.hypot(...differences);
}
export function summarizeResilience(inputs: ResilienceEvent[]) {
  const events = inputs.map(observation),
    eligible = events.filter((e) => e.sol !== null);
  const dexes = [...new Set(events.map((e) => e.dex))].sort();
  const groups = dexes.map((dex) => {
    const rows = events.filter((e) => e.dex === dex);
    const metrics = Object.fromEntries(
      measures.map((key) => [
        key,
        distribution(rows.flatMap((e) => (e[key] === null ? [] : [e[key]]))),
      ]),
    ) as Record<Measure, ReturnType<typeof distribution>>;
    return {
      dex,
      count: rows.length,
      metrics,
      recovered: rows.filter((e) => e.recovery === "Recovered").length,
      censored: rows.filter(
        (e) => e.recovery === "Still below baseline at cutoff",
      ).length,
      noDecline: rows.filter((e) => e.recovery === "No observed decline")
        .length,
    };
  });
  const comparisons = [];
  for (let i = 0; i < dexes.length; i++)
    for (const second of dexes.slice(i + 1)) {
      const first = dexes[i],
        edges = [];
      for (const a of eligible.filter((e) => e.dex === first))
        for (const b of eligible.filter((e) => e.dex === second)) {
          const d = distance(a, b);
          if (d !== null) edges.push({ a, b, d });
        }
      edges.sort(
        (x, y) =>
          x.d - y.d ||
          x.a.id.localeCompare(y.a.id) ||
          x.b.id.localeCompare(y.b.id),
      );
      const used = new Set<string>(),
        pairs = [];
      for (const { a, b } of edges) {
        if (used.has(a.id) || used.has(b.id)) continue;
        used.add(a.id);
        used.add(b.id);
        pairs.push({
          first: a.id,
          second: b.id,
          difference: new N(a.sol!).minus(b.sol!).toString(),
          bothCaps: a.cap !== null && b.cap !== null,
        });
      }
      comparisons.push({
        first,
        second,
        pairs,
        ...distribution(pairs.map((p) => p.difference)),
      });
    }
  return {
    kind: "resilience" as const,
    method: "dex-resilience/1",
    title: "How did Solana pools respond to liquidity withdrawals?",
    eligible: eligible.length,
    retained: events.length,
    candidates: events.reduce((sum, e) => sum + e.eventCount, 0),
    protocols: dexes.length,
    groups,
    comparisons,
    observations: events.map(({ closes: _closes, ...e }) => ({
      ...e,
      prices: _closes.length,
    })),
  };
}
