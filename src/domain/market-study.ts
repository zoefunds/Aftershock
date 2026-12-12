import Decimal from "decimal.js";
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
export type MarketStudyKind = "activity" | "fragmentation";
export const marketTitles = {
  activity: "Where liquidity sits and trading happens",
  fragmentation: "How concentrated are a token’s observed pool reserves?",
};
const add = (values: string[]) =>
  values.reduce((n, x) => n.add(x), new Amount(0));
export function summarizeMarkets(inputs: MarketInput[], kind: MarketStudyKind) {
  const eligible = inputs.filter(
    (p) => p.reserve !== null && p.volume !== null,
  );
  const reserve = add(eligible.map((p) => p.reserve!)),
    volume = add(eligible.map((p) => p.volume!));
  const groups = new Map<string, MarketInput[]>();
  for (const p of eligible) {
    const key = kind === "activity" ? p.dex : p.mint;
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
  return {
    method: "market-comparison/1",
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
}
