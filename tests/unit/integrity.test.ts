import { liquidityRequestFailure } from "../../src/server/protocols";
import { compareVault, vaultUnits } from "../../src/domain/vault-quantity";
import { decimal } from "../../src/domain/schemas";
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
    withdrawalReceipt: false,
    depositReceipt: false,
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

it("keeps finalized vault quantities exact and compares signed same-mint event legs", () => {
  const v = {
    vault: "vault",
    mint: "base",
    delta: "-862000550125893",
    decimals: 6,
  };
  const e = {
    base_mint: "base",
    quote_mint: "quote",
    base_amount: "862000550.125893",
    quote_amount: "1125.916257127",
    kind: "remove",
  };
  expect(compareVault(v, e)).toMatchObject({
    units: "-862000550.125893",
    matches: true,
  });
  expect(compareVault({ ...v, mint: "other" }, e).matches).toBeNull();
  expect(compareVault(v, { ...e, kind: "add" }).matches).toBe(false);
  expect(vaultUnits("18446744073709551615", 9)).toBe("18446744073.709551615");
  for (const d of [-1, 1.5, 256]) expect(vaultUnits("1", d)).toBeNull();
  expect(vaultUnits("18446744073709551616", 0)).toBeNull();
});
it("bounds provider decimal exponents and rejects already-rounded JSON integers", () => {
  for (const x of [
    "1e99999",
    "1e-256",
    "1e256",
    "-1",
    "NaN",
    "Infinity",
    Number.MAX_SAFE_INTEGER + 1,
  ])
    expect(decimal.safeParse(x).success).toBe(false);
  for (const x of ["0", "1e-255", "18446744073709551615", "3.125e3"])
    expect(decimal.safeParse(x).success).toBe(true);
});

it("separates known unsupported venues from rejected requests with unknown causes", () => {
  expect(liquidityRequestFailure("Orca Whirlpool", false)).toBe(
    "EVENTS_UNSUPPORTED",
  );
  expect(liquidityRequestFailure("PumpSwap", true)).toBe(
    "CG_LIQUIDITY_CURSOR_REJECTED",
  );
  expect(liquidityRequestFailure("Meteora DAMM V2", false)).toBe(
    "CG_LIQUIDITY_REQUEST_REJECTED",
  );
  expect(liquidityRequestFailure(undefined, false)).toBe(
    "CG_LIQUIDITY_REQUEST_REJECTED",
  );
});
