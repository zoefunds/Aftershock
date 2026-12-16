import Decimal from "decimal.js";

type Point = { t: number; value: string; source: string };
type Pool = { address: string; name: string; dex: string };

function latest(points: Point[], low: number, high: number) {
  return points
    .filter((point) => point.t >= low && point.t <= high)
    .reduce<Point | null>(
      (best, point) => (!best || point.t > best.t ? point : best),
      null,
    );
}

function measured(points: Point[], eventTime: number, cursor: number) {
  const baseline = latest(points, eventTime - 600, eventTime);
  if (!baseline || !new Decimal(baseline.value).gt(0))
    return {
      status: "No recent pre-event close",
      baseline,
      outcome: null,
      percent: null,
    };
  if (cursor <= eventTime)
    return {
      status: "Advance past the event",
      baseline,
      outcome: null,
      percent: null,
    };
  const outcome = latest(points, Math.max(eventTime + 1, cursor - 600), cursor);
  if (!outcome || !new Decimal(outcome.value).gt(0))
    return {
      status: "No recent post-event close",
      baseline,
      outcome,
      percent: null,
    };
  return {
    status: "Measured",
    baseline,
    outcome,
    percent: new Decimal(outcome.value)
      .div(baseline.value)
      .minus(1)
      .mul(100)
      .toString(),
  };
}

export function crossPoolResponses(
  pools: Pool[],
  bars: (Point & { pool: string })[],
  benchmark: Point[],
  eventTime: number,
  cursor: number,
) {
  const sol = measured(benchmark, eventTime, cursor);
  const observations = pools.map((pool) => {
    const response = measured(
      bars.filter((bar) => bar.pool === pool.address),
      eventTime,
      cursor,
    );
    return {
      ...pool,
      ...response,
      adjusted:
        response.percent !== null && sol.percent !== null
          ? new Decimal(response.percent).minus(sol.percent).toString()
          : null,
    };
  });
  return { sol, observations };
}
