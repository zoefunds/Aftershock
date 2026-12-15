import { it, expect } from "vitest";
import {
  summarizeLifecycle,
  type LifecyclePoolInput,
} from "../../src/domain/lifecycle-study";

const mint = "BTMoS9bQfNitPpZQkBrLW4Njd4G3GW7ESZyA7cxnETCH";
const asOf = "2026-12-15T15:00:00.000Z";
const pools: LifecyclePoolInput[] = [
  {
    pool: "pool-a",
    tokenMint: mint,
    dex: "venue-a",
    name: "TOKEN / SOL",
    role: "base",
    created: "2026-12-14T12:00:00.000Z",
    discovered: "2026-12-14T13:00:00.000Z",
    source: "pool-source-a",
    snapshotSource: "snapshot-source-a",
    captured: "2026-12-15T14:45:00.000Z",
    reserve: "100",
    events: [
      {
        providerId: "add-1",
        signature: "signature-a",
        t: "2026-12-14T12:10:00.000Z",
        kind: "add",
        usd: "20",
        source: "event-source-a",
        rpcMatched: true,
      },
    ],
  },
  {
    pool: "pool-b",
    tokenMint: mint,
    dex: "venue-b",
    name: "TOKEN / USDC",
    role: "base",
    created: "2026-12-14T13:00:00.000Z",
    discovered: "2026-12-14T13:30:00.000Z",
    source: "pool-source-b",
    snapshotSource: "snapshot-source-b",
    captured: "2026-12-15T14:30:00.000Z",
    reserve: "300",
    events: [
      {
        providerId: "remove-1",
        signature: "signature-b",
        t: "2026-12-14T13:10:00.000Z",
        kind: "remove",
        usd: null,
        source: "event-source-b",
        rpcMatched: false,
      },
    ],
  },
  {
    pool: "pool-c",
    tokenMint: mint,
    dex: "venue-b",
    name: "OTHER / TOKEN",
    role: "quote",
    created: null,
    discovered: "2026-12-15T12:00:00.000Z",
    source: "pool-source-c",
    snapshotSource: "old-source",
    captured: "2026-12-15T12:00:00.000Z",
    reserve: "999999999",
    events: [],
  },
];

it("freezes a dated multi-venue lifecycle without treating old reserves as current", () => {
  const result = summarizeLifecycle(pools, asOf);
  expect(result).toMatchObject({
    kind: "lifecycle",
    method: "token-lifecycle/1",
    selected: 3,
    eligible: 2,
    protocols: 2,
    createdPools: 2,
    recentReserve: "400",
    reserveHhi: "0.625",
    eventCount: 2,
    additions: 1,
    removals: 1,
    rpcMatched: 1,
  });
  expect(result.venues.find((v) => v.dex === "venue-b")?.reserve).toBe("300");
  expect(result.poolEvidence).toHaveLength(3);
  expect(result.sources).toBe(8);
});

it("rejects duplicate pools, mismatched mints and events after the cutoff", () => {
  expect(() => summarizeLifecycle([...pools, pools[0]], asOf)).toThrow(
    "DUPLICATE_LIFECYCLE_POOL",
  );
  expect(() =>
    summarizeLifecycle(
      [{ ...pools[0], tokenMint: "other" }, ...pools.slice(1)],
      asOf,
    ),
  ).toThrow("LIFECYCLE_MINT_MISMATCH");
  expect(() =>
    summarizeLifecycle(
      [
        {
          ...pools[0],
          events: [{ ...pools[0].events[0], t: "2026-12-16T00:00:00.000Z" }],
        },
        ...pools.slice(1),
      ],
      asOf,
    ),
  ).toThrow("LIFECYCLE_EVENT_AFTER_CUTOFF");
});
