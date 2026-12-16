import bs58 from "bs58";
import { createHash } from "node:crypto";
import { z } from "zod";
import { address } from "./schemas";
export const decodeVersion = "lp-instruction/1";
type Layout = {
  name: string;
  kind: "add" | "remove";
  pool: number;
  vaults: [number, number];
  accounts: number;
  bytes: number;
};
function layout(
  name: string,
  kind: "add" | "remove",
  pool: number,
  vaults: [number, number],
  accounts: number,
  bytes: number,
): Layout {
  return { name, kind, pool, vaults, accounts, bytes };
}
// Account order and serialized fixed-width arguments are from the pinned IDLs in API_CAPABILITIES.
const layouts: Record<string, Layout[]> = {
  pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA: [
    layout("deposit", "add", 0, [9, 10], 15, 32),
    layout("withdraw", "remove", 0, [9, 10], 15, 32),
  ],
  cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG: [
    layout("add_liquidity", "add", 0, [4, 5], 14, 40),
    layout("remove_liquidity", "remove", 1, [5, 6], 15, 40),
    layout("remove_all_liquidity", "remove", 1, [5, 6], 15, 24),
  ],
  CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C: [
    layout("deposit", "add", 2, [6, 7], 13, 32),
    layout("withdraw", "remove", 2, [6, 7], 14, 32),
  ],
  CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK: [
    layout("decrease_liquidity", "remove", 3, [5, 6], 12, 40),
    layout("decrease_liquidity_v2", "remove", 3, [5, 6], 16, 40),
  ],
  whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc: [
    layout("increase_liquidity", "add", 0, [7, 8], 11, 40),
    layout("decrease_liquidity", "remove", 0, [7, 8], 11, 40),
  ],
};
const disc = (name: string) =>
  createHash("sha256")
    .update("global:" + name)
    .digest()
    .subarray(0, 8)
    .toString("hex");
const lookup = new Map(
  Object.entries(layouts).flatMap(([program, entries]) =>
    entries.map((l) => [program + ":" + disc(l.name), l] as const),
  ),
);
export const instructionSchema = z.object({
  programId: address.optional(),
  accounts: z.array(address).optional(),
  data: z.string().max(5000).optional(),
});
export const balanceSchema = z.object({
  accountIndex: z.number().int().nonnegative(),
  mint: address,
  owner: address.optional(),
  programId: address.optional(),
  uiTokenAmount: z.object({
    amount: z
      .string()
      .max(20)
      .regex(/^\d+$/)
      .refine(
        (v) => /^\d{1,20}$/.test(v) && BigInt(v) <= 18446744073709551615n,
      ),
    decimals: z.number().int().min(0).max(255),
  }),
});
type Balance = z.infer<typeof balanceSchema>;
export const tokenDeltaVersion = "rpc-token-balance/1";
/** A matched pre/post account delta is not, by itself, a token transfer or migration. */
export function tokenAccountDeltas(
  keys: string[],
  before: Balance[],
  after: Balance[],
) {
  return after.flatMap((post) => {
    const pre = before.find(
      (value) =>
        value.accountIndex === post.accountIndex && value.mint === post.mint,
    );
    const account = keys[post.accountIndex];
    if (
      !pre ||
      !account ||
      !pre.owner ||
      !post.owner ||
      pre.owner !== post.owner ||
      pre.uiTokenAmount.decimals !== post.uiTokenAmount.decimals ||
      (pre.programId && post.programId && pre.programId !== post.programId)
    )
      return [];
    const delta =
      BigInt(post.uiTokenAmount.amount) - BigInt(pre.uiTokenAmount.amount);
    if (delta === 0n) return [];
    return [
      {
        account,
        mint: post.mint,
        owner: post.owner,
        tokenProgram: post.programId ?? pre.programId ?? null,
        rawBefore: pre.uiTokenAmount.amount,
        rawAfter: post.uiTokenAmount.amount,
        deltaRaw: String(delta),
        decimals: post.uiTokenAmount.decimals,
        version: tokenDeltaVersion,
      },
    ];
  });
}
export function decodeLiquidityInstructions(
  instructions: z.infer<typeof instructionSchema>[],
  keys: string[],
  pool: string,
  before: Balance[],
  after: Balance[],
) {
  return instructions.flatMap((ix, ordinal) => {
    if (!ix.data || !ix.programId || !ix.accounts || !layouts[ix.programId])
      return [];
    let bytes: Buffer;
    try {
      bytes = Buffer.from(bs58.decode(ix.data));
    } catch {
      return [];
    }
    const l = lookup.get(
      ix.programId + ":" + bytes.subarray(0, 8).toString("hex"),
    );
    if (
      !l ||
      bytes.length !== l.bytes ||
      ix.accounts.length < l.accounts ||
      ix.accounts[l.pool] !== pool
    )
      return [];
    const accounts = ix.accounts;
    const vaults = l.vaults.map((index) => {
      const vault = accounts[index],
        i = keys.indexOf(vault);
      const a = before.find((x) => x.accountIndex === i),
        b = after.find((x) => x.accountIndex === i);
      if (
        !a ||
        !b ||
        a.mint !== b.mint ||
        a.uiTokenAmount.decimals !== b.uiTokenAmount.decimals
      )
        return { vault, mint: null, delta: null, decimals: null };
      return {
        vault,
        mint: a.mint,
        delta: String(
          BigInt(b.uiTokenAmount.amount) - BigInt(a.uiTokenAmount.amount),
        ),
        decimals: a.uiTokenAmount.decimals,
      };
    });
    const sign = l.kind === "add" ? 1n : -1n;
    const directionMatched =
      vaults[0].vault !== vaults[1].vault &&
      vaults[0].mint !== vaults[1].mint &&
      vaults.every((v) => v.delta !== null && BigInt(v.delta) * sign >= 0n) &&
      vaults.some((v) => v.delta !== null && BigInt(v.delta) * sign > 0n);
    return [
      {
        ordinal,
        program: ix.programId,
        instruction: l.name,
        kind: l.kind,
        vaults,
        directionMatched,
        version: decodeVersion,
      },
    ];
  });
}
