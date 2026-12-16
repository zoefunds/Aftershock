import Decimal from "decimal.js";

const Amount = Decimal.clone({
  precision: 40,
  rounding: Decimal.ROUND_HALF_UP,
});
export const PRICE_COMPARISON_WINDOW_MS = 15 * 60 * 1000;
export const PRICE_MIN_POOL_RESERVE_USD = "10000";

export type PricePool = {
  address: string;
  dex: string;
  mint: string;
  price: string | null;
  reserve: string | null;
  captured_at: string | null;
  base_fields_applicable: boolean | null;
  snapshot_source: string | null;
};

/** Descriptive spread between provider marks for the same base mint, never an executable quote. */
export function tokenPriceDispersion<T extends PricePool>(
  mint: string,
  pools: T[],
  now = Date.now(),
) {
  const latest = new Map<string, T>();
  for (const pool of pools) {
    const previous = latest.get(pool.address);
    if (
      !previous ||
      Date.parse(pool.captured_at ?? "") >
        Date.parse(previous.captured_at ?? "")
    )
      latest.set(pool.address, pool);
  }
  const basePools = [...latest.values()].filter((pool) => pool.mint === mint);
  const usable = basePools.filter((pool) => {
    const captured = Date.parse(pool.captured_at ?? "");
    return (
      pool.base_fields_applicable === true &&
      pool.snapshot_source !== null &&
      Number.isFinite(captured) &&
      pool.price !== null &&
      pool.reserve !== null &&
      new Amount(pool.price).gt(0) &&
      new Amount(pool.reserve).gte(PRICE_MIN_POOL_RESERVE_USD)
    );
  });
  const asOfMs = usable.length
    ? Math.max(...usable.map((pool) => Date.parse(pool.captured_at!)))
    : null;
  const comparable = usable.filter(
    (pool) =>
      asOfMs !== null &&
      Date.parse(pool.captured_at!) >= asOfMs - PRICE_COMPARISON_WINDOW_MS,
  );
  const protocols = new Set(comparable.map((pool) => pool.dex)).size;
  const ordered = [...comparable].sort((a, b) =>
    new Amount(a.price!).comparedTo(new Amount(b.price!)),
  );
  const low = protocols >= 2 ? ordered[0] : null;
  const high = protocols >= 2 ? ordered.at(-1)! : null;
  return {
    asOf: asOfMs === null ? null : new Date(asOfMs).toISOString(),
    freshness:
      asOfMs === null
        ? "No eligible mark"
        : asOfMs > now + 5 * 60 * 1000
          ? "Timestamp needs review"
          : now - asOfMs > 60 * 60 * 1000
            ? "Historical snapshot"
            : "Recent observation",
    basePools: basePools.length,
    eligible: usable.length,
    comparable: comparable.length,
    protocols,
    low,
    high,
    spreadPct:
      low && high
        ? new Amount(high.price!).div(low.price!).minus(1).mul(100).toString()
        : null,
  };
}
