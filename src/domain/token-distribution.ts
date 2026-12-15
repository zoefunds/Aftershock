import Decimal from "decimal.js";

const Amount = Decimal.clone({
  precision: 32,
  rounding: Decimal.ROUND_HALF_UP,
});
export const TOKEN_RESERVE_WINDOW_MS = 60 * 60 * 1000;

export type TokenPoolReserve = {
  address: string;
  reserve: string | null;
  captured_at: string | null;
};

/** Compares only pools observed near the same token-level capture time. */
export function tokenReserveDistribution<T extends TokenPoolReserve>(
  pools: T[],
  now = Date.now(),
) {
  const captureTime = (pool: T) => {
    const t = pool.captured_at ? Date.parse(pool.captured_at) : NaN;
    return Number.isFinite(t) ? t : -Infinity;
  };
  const byAddress = new Map<string, T>();
  for (const pool of pools) {
    const previous = byAddress.get(pool.address);
    if (!previous || captureTime(pool) > captureTime(previous))
      byAddress.set(pool.address, pool);
  }
  const unique = [...byAddress.values()];
  const captures = unique
    .map((p) => (p.captured_at ? Date.parse(p.captured_at) : NaN))
    .filter(Number.isFinite);
  const asOfMs = captures.length ? Math.max(...captures) : null;
  const asOf = asOfMs === null ? null : new Date(asOfMs).toISOString();
  const comparable = unique.filter((p) => {
    if (p.reserve === null || !p.captured_at || asOfMs === null) return false;
    const t = Date.parse(p.captured_at);
    return (
      Number.isFinite(t) && t <= asOfMs && t >= asOfMs - TOKEN_RESERVE_WINDOW_MS
    );
  });
  const total = comparable.reduce(
    (sum, p) => sum.plus(p.reserve!),
    new Amount(0),
  );
  const shares = new Map<string, string | null>();
  for (const p of comparable)
    shares.set(
      p.address,
      total.gt(0)
        ? new Amount(p.reserve!).div(total).mul(100).toString()
        : null,
    );
  const hhi = total.gt(0)
    ? comparable
        .reduce((sum, p) => {
          const weight = new Amount(p.reserve!).div(total);
          return sum.plus(weight.pow(2));
        }, new Amount(0))
        .toString()
    : null;
  return {
    asOf,
    total: comparable.length ? total.toString() : null,
    hhi,
    shares,
    comparable: comparable.length,
    outsideWindow: unique.filter(
      (p) => p.reserve !== null && !shares.has(p.address),
    ).length,
    missing: unique.filter((p) => p.reserve === null).length,
    listed: unique.length,
    freshness:
      asOfMs === null
        ? "No snapshot"
        : asOfMs > now + 5 * 60 * 1000
          ? "Timestamp needs review"
          : now - asOfMs > TOKEN_RESERVE_WINDOW_MS
            ? "Historical snapshot"
            : "Recent observation",
  };
}
