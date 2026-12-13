import { expect, it } from "vitest";
import { mintIdentity, marketFlags } from "../../src/domain/identity";
import { classifyMigration } from "../../src/domain/migration";
import {
  reserveSensitivity,
  type MarketInput,
} from "../../src/domain/market-study";
it("resolves issuer identity by exact mint and preserves original symbols", () => {
  expect(mintIdentity("unknown", "USDC").reference).toBeNull();
  expect(mintIdentity("unknown", "UЅDC").lookalike).toBe(true);
  expect(mintIdentity("unknown", "ＵＳＤＣ").lookalike).toBe(true);
  expect(
    mintIdentity("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "USDC")
      .reference?.name,
  ).toBe("USDC");
  expect(
    marketFlags({
      reserve: "100000000",
      market_cap: "170000000000",
      fdv: "10",
    }),
  ).toHaveLength(3);
  expect(
    marketFlags({ reserve: null, market_cap: null, volume: null }),
  ).toEqual([]);
});
it("rejects invalid candidate timing and amounts", () => {
  const input = {
    sameMint: true,
    seconds: 20,
    outAmount: "3",
    inAmount: "3",
    sameAuthority: true,
  };
  for (const v of ["abc", "Infinity", "NaN", "1e10000", "-1", "0"])
    expect(classifyMigration({ ...input, inAmount: v })).toBe(
      "Insufficient evidence",
    );
  expect(classifyMigration({ ...input, seconds: NaN })).toBe(
    "Insufficient evidence",
  );
});
it("removes the largest eligible pool deterministically and leaves an empty denominator missing", () => {
  const p = {
    name: "test",
    pool: "A",
    mint: "m",
    quote: "q",
    dex: "d",
    source: null,
    captured: null,
    reserve: "100000000",
    volume: "1",
  } satisfies MarketInput;
  const r = reserveSensitivity([
    p,
    { ...p, pool: "B", reserve: "10000000", dex: "e" },
    { ...p, pool: "C", volume: null },
  ])!;
  expect(r.raw.n).toEqual(2);
  expect(r.withoutLargest.share).toEqual("0");
  expect(r.belowThreshold.n).toEqual(1);
  expect(r.missing).toEqual(1);
  expect(reserveSensitivity([p])?.withoutLargest.share).toBeNull();
});
