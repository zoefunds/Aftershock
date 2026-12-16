import { expect, it } from "vitest";
import {
  tokenPriceDispersion,
  type PricePool,
} from "../../src/domain/token-price-dispersion";

const at = "2026-12-16T05:00:00.000Z";
const pool = (part: Partial<PricePool> = {}): PricePool => ({
  address: "pool-a",
  dex: "venue-a",
  mint: "token",
  price: "10",
  reserve: "20000",
  captured_at: at,
  base_fields_applicable: true,
  snapshot_source: "source-a",
  ...part,
});

it("compares distinct recent base-mint provider marks with dated, source-scoped reserves", () => {
  const result = tokenPriceDispersion(
    "token",
    [
      pool(),
      pool({
        address: "pool-b",
        dex: "venue-b",
        price: "10.2",
        snapshot_source: "source-b",
      }),
      pool({ address: "pool-c", dex: "venue-c", price: "99", mint: "other" }),
      pool({
        address: "pool-d",
        dex: "venue-d",
        price: "1",
        base_fields_applicable: false,
      }),
      pool({ address: "pool-e", dex: "venue-e", price: "1", reserve: "9999" }),
      pool({
        address: "pool-f",
        dex: "venue-f",
        price: "1",
        captured_at: "2026-12-16T04:44:00.000Z",
      }),
      pool({
        address: "pool-a",
        dex: "venue-a",
        price: "8",
        captured_at: "2026-12-16T04:00:00.000Z",
      }),
    ],
    Date.parse(at),
  );
  expect(result).toMatchObject({
    basePools: 5,
    eligible: 3,
    comparable: 2,
    protocols: 2,
    spreadPct: "2",
    freshness: "Recent observation",
  });
  expect(result.low?.address).toBe("pool-a");
  expect(result.high?.address).toBe("pool-b");
});

it("withholds a cross-venue spread when only one protocol has comparable evidence", () => {
  const result = tokenPriceDispersion(
    "token",
    [
      pool(),
      pool({
        address: "pool-b",
        price: "15",
        captured_at: "2026-12-16T04:44:00.000Z",
      }),
    ],
    Date.parse(at),
  );
  expect(result.spreadPct).toBeNull();
  expect(result.protocols).toBe(1);
  expect(result.freshness).toBe("Recent observation");
});
