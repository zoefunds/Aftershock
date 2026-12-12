import Decimal from "decimal.js";
Decimal.set({ precision: 40 });
export const method = "1.0.0";
export const horizons = [300, 1800, 3600, 21600, 86400];
export type Metric = {
  value: string | null;
  unit: string;
  status: "complete" | "partial" | "unavailable" | "pending";
  reason: string | null;
};
export const ok = (v: Decimal.Value, unit: string): Metric => ({
  value: new Decimal(v).toString(),
  unit,
  status: "complete",
  reason: null,
});
export const missing = (
  reason: string,
  unit: string,
  status: Metric["status"] = "unavailable",
): Metric => ({ value: null, unit, status, reason });
export type Point = { t: number; p: string; source: string };
export type Bar = {
  t: number;
  o: string;
  h: string;
  l: string;
  c: string;
  v: string;
  source: string;
};
export type Snapshot = { t: number; reserve: string | null; source: string };
export type Flow = {
  t: number;
  kind: "add" | "remove";
  usd: string | null;
  source: string;
};
export type Trade = {
  t: number;
  usd: string | null;
  actor: string | null;
  anomalous: boolean | null;
  from: string;
  to: string;
};
export type Window = { lo: number; hi: number; status: string };
export const sum = (values: Decimal.Value[]) =>
  values.reduce<Decimal>((a, b) => a.plus(b), new Decimal(0));
export function quantile(values: string[], q: number) {
  if (!values.length) return null;
  const sorted = values.map((v) => new Decimal(v)).sort((a, b) => a.cmp(b));
  const i = (sorted.length - 1) * q,
    lower = Math.floor(i);
  return sorted[lower]
    .plus(sorted[Math.ceil(i)].minus(sorted[lower]).times(i - lower))
    .toString();
}
export function covered(windows: Window[], lo: number, hi: number) {
  let edge = lo;
  for (const w of windows
    .filter((x) => x.status === "complete")
    .sort((a, b) => a.lo - b.lo)) {
    if (w.hi < edge) continue;
    if (w.lo > edge) break;
    edge = Math.max(edge, w.hi);
    if (edge >= hi) return true;
  }
  return false;
}
export function intensity(
  usd: string | null,
  snapshots: Snapshot[],
  t0: number,
) {
  const baseline = snapshots
    .filter((v) => v.t < t0 && v.t >= t0 - 600)
    .sort((a, b) => b.t - a.t)[0];
  if (
    usd === null ||
    !baseline?.reserve ||
    !new Decimal(baseline.reserve).gt(0)
  )
    return missing("PRE_EVENT_RESERVE_UNAVAILABLE", "percent");
  const metric = ok(
    new Decimal(usd).div(baseline.reserve).times(100),
    "percent",
  );
  if (new Decimal(metric.value!).gt(100)) {
    metric.status = "partial";
    metric.reason = "VALUE_CONSISTENCY";
  }
  return metric;
}
export function prices(bars: Bar[]): Point[] {
  return bars
    .filter((b) => new Decimal(b.v).gt(0))
    .map((b) => ({ t: b.t + 300, p: b.c, source: b.source }));
}
export function aligned(points: Point[], at: number, lag = 600) {
  return (
    points
      .filter((p) => p.t <= at && p.t >= at - lag && new Decimal(p.p).gt(0))
      .sort((a, b) => b.t - a.t)[0] ?? null
  );
}
export function response(
  points: Point[],
  t0: number,
  h: number,
  asOf: number,
  isBenchmark = false,
) {
  if (t0 + h > asOf) return missing("HORIZON_PENDING", "percent", "pending");
  const pre = aligned(points, t0),
    post = aligned(points, t0 + h);
  if (!pre || !post || post.t <= t0)
    return missing("PRICE_ALIGNMENT_UNAVAILABLE", "percent");
  if (isBenchmark) {
    const ordered = points
      .filter((p) => p.t <= post.t && p.t >= pre.t - 3600)
      .map((p) => p.t)
      .sort((a, b) => a - b);
    const steps = ordered.slice(1).map((v, i) => String(v - ordered[i]));
    const resolution = quantile(steps, 0.5);
    if (!resolution || Number(resolution) > Math.min(h * 1.1, 600))
      return missing("BENCHMARK_RESOLUTION", "percent");
  }
  return ok(new Decimal(post.p).div(pre.p).minus(1).times(100), "percent");
}
export function difference(a: Metric, b: Metric) {
  return a.value !== null && b.value !== null
    ? ok(new Decimal(a.value).minus(b.value), "percentage_points")
    : missing(
        a.reason || b.reason || "COMPARISON_UNAVAILABLE",
        "percentage_points",
        a.status === "pending" || b.status === "pending"
          ? "pending"
          : "unavailable",
      );
}
export function replenishment(
  usd: string | null,
  flows: Flow[],
  t0: number,
  h: number,
  complete: boolean,
  asOf: number,
) {
  if (t0 + h > asOf) return missing("HORIZON_PENDING", "ratio", "pending");
  const adds = flows.filter(
    (f) => f.t > t0 && f.t <= t0 + h && f.kind === "add",
  );
  if (
    !complete ||
    adds.some((f) => f.usd === null) ||
    !usd ||
    !new Decimal(usd).gt(0)
  )
    return missing("LIQUIDITY_COVERAGE_OR_VALUE", "ratio");
  return ok(sum(adds.map((f) => f.usd!)).div(usd), "ratio");
}
export function concentration(
  trades: Trade[],
  mint: string,
  complete: boolean,
) {
  const qualifying = trades.filter((t) => !t.anomalous),
    unknown = qualifying.filter((t) => !t.actor),
    amounts = new Map<string, Decimal>();
  for (const t of qualifying) {
    if (t.actor && t.usd !== null)
      amounts.set(
        t.actor,
        (amounts.get(t.actor) ?? new Decimal(0)).plus(t.usd),
      );
  }
  const known = sum([...amounts.values()]),
    total = sum(qualifying.flatMap((t) => (t.usd === null ? [] : [t.usd])));
  const shares = [...amounts.values()]
    .sort((a, b) => b.cmp(a))
    .map((v) => (known.gt(0) ? v.div(known) : new Decimal(0)));
  const hhi = known.gt(0)
    ? ok(sum(shares.map((s) => s.pow(2))), "ratio")
    : missing("NO_OBSERVED_ADDRESS_VOLUME", "ratio");
  if (
    hhi.value !== null &&
    (!complete ||
      qualifying.some((t) => t.usd === null) ||
      total.minus(known).gt(total.mul(0.1)))
  ) {
    hhi.status = "partial";
    hhi.reason = "INCOMPLETE_TRADES_OR_ACTORS";
  }
  return {
    hhi,
    count: qualifying.length,
    unknown: unknown.length,
    addresses: amounts.size,
    excluded: trades.length - qualifying.length,
    top1: shares[0]?.toString() ?? null,
    top5: shares.length ? sum(shares.slice(0, 5)).toString() : null,
    buyUsd: sum(
      qualifying
        .filter((t) => t.to === mint && t.usd !== null)
        .map((t) => t.usd!),
    ).toString(),
    sellUsd: sum(
      qualifying
        .filter((t) => t.from === mint && t.usd !== null)
        .map((t) => t.usd!),
    ).toString(),
    interpretable: hhi.status === "complete" && qualifying.length >= 20,
  };
}
export function completeness(
  checks: Record<
    string,
    "pass" | "partial" | "missing" | "pending" | "not_applicable"
  >,
) {
  const applicable = Object.values(checks).filter(
    (c) => c !== "not_applicable",
  );
  const passed = applicable.filter((c) => c === "pass").length;
  return {
    checks,
    passed,
    applicable: applicable.length,
    metric: applicable.length
      ? ok(new Decimal(passed).div(applicable.length).times(100), "percent")
      : missing("NO_APPLICABLE_CHECKS", "percent"),
  };
}
export type Candidate = {
  pool: string;
  mint: string;
  quote: string;
  dex: string;
  created: number | null;
  bars: Bar[];
  reserve: Snapshot[];
  baselineClear: boolean;
};
function features(p: Candidate, t0: number) {
  if (p.created === null || p.created >= t0) return null;
  const end = Math.floor(t0 / 300) * 300;
  const bars = p.bars
    .filter((b) => b.t >= end - 3600 && b.t + 300 <= end && Number(b.v) > 0)
    .sort((a, b) => a.t - b.t);
  if (
    bars.length !== 12 ||
    bars.some((b, i) => i > 0 && b.t - bars[i - 1].t !== 300)
  )
    return null;
  const changes = bars
    .slice(1)
    .map((b, i) => new Decimal(b.c).div(bars[i].c).ln());
  const avg = sum(changes).div(changes.length);
  const vol = sum(changes.map((v) => v.minus(avg).pow(2)))
    .div(changes.length)
    .sqrt();
  const snapshot = p.reserve
    .filter((s) => s.t < t0 && s.t >= t0 - 600)
    .sort((a, b) => b.t - a.t)[0];
  return {
    volume: sum(bars.map((b) => b.v)).toNumber(),
    age: (t0 - p.created) / 86400,
    volatility: vol.toNumber(),
    reserve:
      snapshot?.reserve && Number(snapshot.reserve) > 0
        ? Number(snapshot.reserve)
        : null,
  };
}
export function match(treated: Candidate, others: Candidate[], t0: number) {
  const f = features(treated, t0),
    mode = f?.reserve ? "full" : "reduced";
  if (!f)
    return { mode, peers: [], reason: "TREATED_PRE_EVENT_FEATURES_MISSING" };
  const sorted = others
    .flatMap((p) => {
      if (
        !p.baselineClear ||
        p.mint === treated.mint ||
        p.dex !== treated.dex ||
        p.quote !== treated.quote
      )
        return [];
      const c = features(p, t0);
      if (!c) return [];
      const ageRatio = (c.age + 1) / (f.age + 1);
      if (ageRatio < 1 / 3 || ageRatio > 3) return [];
      if (
        f.reserve &&
        (!c.reserve || c.reserve / f.reserve < 0.2 || c.reserve / f.reserve > 5)
      )
        return [];
      const components = [
        (Math.log1p(c.volume) - Math.log1p(f.volume)) / 2,
        Math.log(ageRatio),
        Math.asinh(c.volatility / 0.02) - Math.asinh(f.volatility / 0.02),
      ];
      if (f.reserve && c.reserve)
        components.push(Math.log(c.reserve / f.reserve));
      const distance = Math.hypot(...components);
      return distance <= 2.5
        ? [{ pool: p.pool, mint: p.mint, distance, features: c }]
        : [];
    })
    .sort((a, b) => a.distance - b.distance || (a.pool < b.pool ? -1 : 1));
  const seen = new Set<string>();
  const peers = sorted
    .filter((p) => {
      if (seen.has(p.mint)) return false;
      seen.add(p.mint);
      return true;
    })
    .slice(0, 5);
  return {
    mode,
    peers,
    reason: peers.length < 3 ? "FEWER_THAN_THREE_CONTROLS" : null,
  };
}
