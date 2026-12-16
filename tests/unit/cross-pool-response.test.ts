import { describe, expect, it } from "vitest";
import { crossPoolResponses } from "../../src/domain/cross-pool-response";

const pools = [{ address: "pool-a", name: "Pool A", dex: "DEX A" }];
const bars = [
  { pool: "pool-a", t: 995, value: "2", source: "pre" },
  { pool: "pool-a", t: 1295, value: "2.2", source: "post" },
];
const sol = [
  { t: 990, value: "100", source: "sol-pre" },
  { t: 1290, value: "102", source: "sol-post" },
];

describe("cross-pool replay response", () => {
  it("uses closed observations through the playhead and preserves source IDs", () => {
    const before = crossPoolResponses(pools, bars, sol, 1000, 1000);
    expect(before.observations[0].percent).toBeNull();
    const after = crossPoolResponses(pools, bars, sol, 1000, 1300);
    expect(after.observations[0]).toMatchObject({
      status: "Measured",
      percent: "10",
      adjusted: "8",
      baseline: { source: "pre" },
      outcome: { source: "post" },
    });
  });

  it("marks stale or absent prices as missing instead of zero", () => {
    expect(
      crossPoolResponses(pools, bars, sol, 2000, 2300).observations[0].status,
    ).toBe("No recent pre-event close");
    expect(
      crossPoolResponses(pools, bars, sol, 1000, 2000).observations[0].status,
    ).toBe("No recent post-event close");
    const noSol = crossPoolResponses(pools, bars, [], 1000, 1300);
    expect(noSol.observations[0].percent).toBe("10");
    expect(noSol.observations[0].adjusted).toBeNull();
  });
});
