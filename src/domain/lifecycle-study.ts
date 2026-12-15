import Decimal from "decimal.js";

const Amount = Decimal.clone({
  precision: 32,
  rounding: Decimal.ROUND_HALF_UP,
});
export const LIFECYCLE_METHOD = "token-lifecycle/1";
export const LIFECYCLE_POOL_LIMIT = 100;
export const LIFECYCLE_EVENT_LIMIT = 150;

export type LifecycleEventInput = {
  providerId: string;
  signature: string;
  t: string;
  kind: "add" | "remove";
  usd: string | null;
  source: string;
  rpcMatched: boolean;
};
export type LifecyclePoolInput = {
  pool: string;
  tokenMint: string;
  dex: string;
  name: string;
  role: "base" | "quote";
  created: string | null;
  discovered: string;
  source: string;
  snapshotSource: string | null;
  captured: string | null;
  reserve: string | null;
  events: LifecycleEventInput[];
};

export function summarizeLifecycle(inputs: LifecyclePoolInput[], asOf: string) {
  if (!Number.isFinite(Date.parse(asOf))) throw new Error("INVALID_CUTOFF");
  const mint = inputs[0]?.tokenMint;
  if (!mint || inputs.some((p) => p.tokenMint !== mint))
    throw new Error("LIFECYCLE_MINT_MISMATCH");
  if (new Set(inputs.map((p) => p.pool)).size !== inputs.length)
    throw new Error("DUPLICATE_LIFECYCLE_POOL");
  const cutoff = Date.parse(asOf);
  const current = inputs.filter((p) => {
    const t = p.captured ? Date.parse(p.captured) : NaN;
    return (
      p.reserve !== null &&
      Number.isFinite(t) &&
      t <= cutoff &&
      t >= cutoff - 60 * 60 * 1000
    );
  });
  const total = current.reduce((n, p) => n.plus(p.reserve!), new Amount(0));
  const events = inputs.flatMap((p) =>
    p.events.map((e) => ({ ...e, pool: p.pool, dex: p.dex, name: p.name })),
  );
  if (
    events.some(
      (e) => !Number.isFinite(Date.parse(e.t)) || Date.parse(e.t) > cutoff,
    )
  )
    throw new Error("LIFECYCLE_EVENT_AFTER_CUTOFF");
  const created = inputs
    .filter((p) => p.created && Date.parse(p.created) <= cutoff)
    .sort(
      (a, b) =>
        a.created!.localeCompare(b.created!) || a.pool.localeCompare(b.pool),
    );
  const venueGroups = new Map<string, LifecyclePoolInput[]>();
  for (const p of inputs) {
    const group = venueGroups.get(p.dex) ?? [];
    group.push(p);
    venueGroups.set(p.dex, group);
  }
  const venues = [...venueGroups.entries()]
    .map(([dex, pools]) => ({
      dex,
      pools: pools.length,
      created: pools.filter(
        (p) => p.created !== null && Date.parse(p.created) <= cutoff,
      ).length,
      recent: current.filter((p) => p.dex === dex).length,
      reserve: current.some((p) => p.dex === dex)
        ? current
            .filter((p) => p.dex === dex)
            .reduce((n, p) => n.plus(p.reserve!), new Amount(0))
            .toString()
        : null,
      events: events.filter((e) => e.dex === dex).length,
      firstPool:
        pools
          .filter((p) => p.created && Date.parse(p.created) <= cutoff)
          .sort((a, b) => a.created!.localeCompare(b.created!))[0]?.pool ??
        null,
    }))
    .sort((a, b) => b.pools - a.pools || a.dex.localeCompare(b.dex));
  const months = new Map<string, number>();
  for (const p of created) {
    const month = p.created!.slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + 1);
  }
  const sourceIds = new Set(
    inputs.flatMap((p) => [
      p.source,
      p.snapshotSource,
      ...p.events.map((e) => e.source),
    ]),
  );
  sourceIds.delete(null);
  return {
    kind: "lifecycle" as const,
    method: LIFECYCLE_METHOD,
    title: `Observable market lifecycle · ${mint}`,
    mint,
    asOf,
    selected: inputs.length,
    eligible: current.length,
    protocols: venues.length,
    createdPools: created.length,
    earliestPool: created[0]
      ? { pool: created[0].pool, dex: created[0].dex, t: created[0].created! }
      : null,
    latestPool: created.at(-1)
      ? {
          pool: created.at(-1)!.pool,
          dex: created.at(-1)!.dex,
          t: created.at(-1)!.created!,
        }
      : null,
    recentReserve: current.length ? total.toString() : null,
    reserveHhi: total.gt(0)
      ? current
          .reduce(
            (n, p) => n.plus(new Amount(p.reserve!).div(total).pow(2)),
            new Amount(0),
          )
          .toString()
      : null,
    eventCount: events.length,
    additions: events.filter((e) => e.kind === "add").length,
    removals: events.filter((e) => e.kind === "remove").length,
    rpcMatched: events.filter((e) => e.rpcMatched).length,
    eventVenues: new Set(events.map((e) => e.dex)).size,
    firstEvent: events.length
      ? [...events].sort((a, b) => a.t.localeCompare(b.t))[0].t
      : null,
    lastEvent: events.length
      ? [...events].sort((a, b) => b.t.localeCompare(a.t))[0].t
      : null,
    sources: sourceIds.size,
    months: [...months.entries()].map(([month, pools]) => ({ month, pools })),
    venues,
    poolEvidence: inputs.map((p) => ({
      pool: p.pool,
      dex: p.dex,
      name: p.name,
      role: p.role,
      created: p.created,
      source: p.source,
      snapshotSource: p.snapshotSource,
      captured: p.captured,
      reserve: p.reserve,
    })),
    poolTimeline: created.map((p) => ({
      pool: p.pool,
      dex: p.dex,
      name: p.name,
      role: p.role,
      t: p.created!,
      source: p.source,
      snapshotSource: p.snapshotSource,
      captured: p.captured,
      reserve: p.reserve,
    })),
    eventTimeline: events.sort(
      (a, b) =>
        a.t.localeCompare(b.t) || a.providerId.localeCompare(b.providerId),
    ),
  };
}
