import Decimal from "decimal.js";
import { marketFlags } from "./identity";
const Amount = Decimal.clone({
  precision: 20,
  rounding: Decimal.ROUND_HALF_UP,
});
export type MarketInput = {
  pool: string;
  dex: string;
  mint: string;
  quote: string;
  name: string;
  source: string | null;
  captured: string | null;
  reserve: string | null;
  volume: string | null;
};
export type MarketStudyKind = "activity" | "fragmentation" | "brief";
export const marketTitles = {
  activity: "Where liquidity sits and trading happens",
  fragmentation: "How concentrated are a token’s observed pool reserves?",
  brief: "Solana long-tail market intelligence brief",
};
const add = (values: string[]) =>
  values.reduce((n, x) => n.add(x), new Amount(0));
export function summarizeMarkets(
  inputs: MarketInput[],
  kind: MarketStudyKind,
  method?: string,
) {
  if (
    (kind === "brief" &&
      method &&
      method !== "market-brief/1" &&
      method !== "market-brief/2") ||
    (kind !== "brief" && method && method !== "market-comparison/1")
  )
    throw new Error("UNKNOWN_MARKET_METHOD");
  const eligible = inputs.filter(
    (p) => p.reserve !== null && p.volume !== null,
  );
  const reserve = add(eligible.map((p) => p.reserve!)),
    volume = add(eligible.map((p) => p.volume!));
  const groups = new Map<string, MarketInput[]>();
  for (const p of eligible) {
    const key = kind === "fragmentation" ? p.mint : p.dex;
    const list = groups.get(key) || [];
    list.push(p);
    groups.set(key, list);
  }
  const share = (a: Decimal, b: Decimal) =>
    b.gt(0) ? a.div(b).mul(100).toString() : null;
  const observations = [...groups.entries()]
    .map(([group, pools]) => {
      const r = add(pools.map((x) => x.reserve!)),
        v = add(pools.map((x) => x.volume!));
      const rs = share(r, reserve),
        vs = share(v, volume);
      return {
        group,
        pools: pools.length,
        protocols: new Set(pools.map((x) => x.dex)).size,
        reserve: r.toString(),
        volume: v.toString(),
        reserveShare: rs,
        volumeShare: vs,
        gap:
          rs !== null && vs !== null
            ? new Amount(vs).minus(rs).toString()
            : null,
        hhi: r.gt(0)
          ? pools
              .reduce(
                (h, p) => h.plus(new Amount(p.reserve!).div(r).pow(2)),
                new Amount(0),
              )
              .toString()
          : null,
        example: pools[0].pool,
      };
    })
    .sort(
      (a, b) =>
        new Amount(b.reserve).cmp(a.reserve) || a.group.localeCompare(b.group),
    );
  const dates = eligible.map((x) => x.captured!).sort();
  const result = {
    method:
      kind === "brief" ? (method ?? "market-brief/2") : "market-comparison/1",
    title: marketTitles[kind],
    kind,
    selected: inputs.length,
    eligible: eligible.length,
    excluded: inputs.length - eligible.length,
    baseMints: new Set(eligible.map((x) => x.mint)).size,
    protocols: new Set(eligible.map((x) => x.dex)).size,
    totalReserve: reserve.toString(),
    totalVolume: volume.toString(),
    earliest: dates[0] ?? null,
    latest: dates.at(-1) ?? null,
    groups: observations,
  };
  if (kind !== "brief") return result;
  const comparison = reserveSensitivity(inputs);
  const brief = {
    ...result,
    sensitivity: comparison
      ? {
          largest: comparison.largest,
          largestShare: comparison.largestShare,
          raw: comparison.raw,
          withoutLargest: comparison.withoutLargest,
        }
      : null,
  };
  if (method === "market-brief/1") return brief;
  return {
    ...brief,
    quality: eligible
      .map((p) => ({
        pool: p.pool,
        dex: p.dex,
        source: p.source,
        reserve: p.reserve,
        volume: p.volume,
        flags: marketFlags(p),
      }))
      .filter((p) => p.flags.length > 0),
  };
}

/** Applies only to immutable activity editions and uses their original eligibility rule. */
export function reserveSensitivity(inputs: MarketInput[]) {
  const eligible = inputs.filter(
    (p) => p.reserve !== null && p.volume !== null,
  );
  const sorted = [...eligible].sort(
    (a, b) =>
      new Amount(b.reserve!).cmp(a.reserve!) ||
      (a.pool < b.pool ? -1 : a.pool > b.pool ? 1 : 0),
  );
  const largest = sorted[0];
  if (!largest) return null;
  function scenario(pools: MarketInput[]) {
    const total = add(pools.map((p) => p.reserve!)),
      group = add(
        pools.filter((p) => p.dex === largest.dex).map((p) => p.reserve!),
      );
    return {
      n: pools.length,
      total: total.toString(),
      group: group.toString(),
      share: total.gt(0) ? group.div(total).mul(100).toString() : null,
    };
  }
  const raw = scenario(sorted);
  return {
    method: "reserve-sensitivity/1",
    selected: inputs.length,
    missing: inputs.length - eligible.length,
    largest,
    raw,
    withoutLargest: scenario(sorted.slice(1)),
    belowThreshold: scenario(
      sorted.filter((p) => new Amount(p.reserve!).lt("100000000")),
    ),
    largestShare: new Amount(raw.total).gt(0)
      ? new Amount(largest.reserve!).div(raw.total).mul(100).toString()
      : null,
  };
}
