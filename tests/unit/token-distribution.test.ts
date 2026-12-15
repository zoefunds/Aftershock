import { it, expect } from "vitest";
import { tokenReserveDistribution } from "../../src/domain/token-distribution";

it("excludes stale and missing reserves from a token's comparable HHI", () => {
  const now = Date.parse("2026-12-15T14:40:00Z");
  const result = tokenReserveDistribution(
    [
      {
        address: "a",
        reserve: "90",
        captured_at: "2026-12-15T14:30:00Z",
      },
      {
        address: "b",
        reserve: "10",
        captured_at: "2026-12-15T14:00:00Z",
      },
      {
        address: "c",
        reserve: "1000",
        captured_at: "2026-12-15T11:00:00Z",
      },
      {
        address: "d",
        reserve: null,
        captured_at: "2026-12-15T14:30:00Z",
      },
    ],
    now,
  );
  expect(result).toMatchObject({
    total: "100",
    hhi: "0.82",
    comparable: 2,
    outsideWindow: 1,
    missing: 1,
    freshness: "Recent observation",
  });
  expect(result.shares.get("a")).toBe("90");
  expect(result.shares.get("b")).toBe("10");
  expect(result.shares.has("c")).toBe(false);
});

it("deduplicates pool addresses and distinguishes zero, historical and absent coverage", () => {
  const now = Date.parse("2026-12-15T14:40:00Z");
  const zero = tokenReserveDistribution(
    [
      {
        address: "a",
        reserve: "1000",
        captured_at: "2026-12-13T14:00:00Z",
      },
      {
        address: "a",
        reserve: "0",
        captured_at: "2026-12-14T14:00:00Z",
      },
      {
        address: "b",
        reserve: "0",
        captured_at: "2026-12-14T14:30:00Z",
      },
    ],
    now,
  );
  expect(zero).toMatchObject({
    listed: 2,
    comparable: 2,
    total: "0",
    hhi: null,
    freshness: "Historical snapshot",
  });
  expect(zero.shares.has("a")).toBe(true);
  expect(zero.shares.get("a")).toBeNull();
  expect(tokenReserveDistribution([], now)).toMatchObject({
    total: null,
    hhi: null,
    freshness: "No snapshot",
  });
});
