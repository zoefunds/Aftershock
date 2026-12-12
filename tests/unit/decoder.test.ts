import { it, expect } from "vitest";
import bs58 from "bs58";
import { decodeLiquidityInstructions as decode } from "../../src/domain/decoder";
import { key } from "../fixtures";
it("requires the official program, discriminator, pool position, layout and consistent vault token deltas", () => {
  const pool = key(1),
    keys = Array.from({ length: 15 }, (_, i) => key(i + 1));
  const bytes = Buffer.alloc(32);
  Buffer.from([183, 18, 70, 156, 148, 109, 161, 34]).copy(bytes);
  const ix = {
    programId: "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
    accounts: keys,
    data: bs58.encode(bytes),
  };
  const balances = (amount: string) =>
    [9, 10].map((i) => ({
      accountIndex: i,
      mint: key(70 + i),
      uiTokenAmount: { amount, decimals: 6 },
    }));
  const call = (items: (typeof ix)[], after: string) =>
    decode(items, keys, pool, balances("100000000000000001"), balances(after));
  expect(call([ix], "100000000000000000")[0]).toMatchObject({
    kind: "remove",
    directionMatched: true,
  });
  expect(call([ix], "100000000000000002")[0].directionMatched).toBe(false);
  expect(call([{ ...ix, programId: key(35) }], "0")).toHaveLength(0);
  expect(call([{ ...ix, accounts: keys.slice(1) }], "0")).toHaveLength(0);
  expect(
    call([{ ...ix, data: bs58.encode(bytes.subarray(0, 8)) }], "0"),
  ).toHaveLength(0);
  expect(decode([ix], keys, pool, [], [])[0].directionMatched).toBe(false);
});
