// Read-only finalized account checks for a bounded CoinGecko market sample.
import "./env";
import bs58 from "bs58";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import Decimal from "decimal.js";
import { z } from "zod";
import { address } from "../src/domain/schemas";
import { cg, withinCallBudget } from "../src/server/provider";
import { db, first } from "../src/server/db";
import { vaultUnits } from "../src/domain/vault-quantity";

const program = "CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK";
const discriminator = createHash("sha256")
  .update("account:PoolState")
  .digest()
  .subarray(0, 8);
const accountSchema = z.object({
  owner: address,
  data: z.tuple([z.string().max(12000), z.literal("base64")]),
});
async function accounts(keys: string[], minContextSlot?: number) {
  const url = new URL(
    process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
  );
  if (url.protocol !== "https:" || url.username || url.password)
    throw new Error("RPC_URL_INVALID");
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getMultipleAccounts",
      params: [
        keys,
        { encoding: "base64", commitment: "finalized", minContextSlot },
      ],
    }),
  });
  if (!r.ok) throw new Error("RPC_HTTP_" + r.status);
  return z
    .object({
      result: z.object({
        context: z.object({ slot: z.number().int() }),
        value: z.array(accountSchema.nullable()).length(keys.length),
      }),
    })
    .parse(await r.json()).result;
}
const keyAt = (data: Buffer, offset: number) =>
  bs58.encode(data.subarray(offset, offset + 32));
async function check() {
  const keys = z
    .array(address)
    .min(1)
    .max(8)
    .parse([...new Set(process.argv.slice(2))]);
  const response = await withinCallBudget(2, () => cg.multi(keys));
  const archive = await first(
    "select compressed from market_response_archive where source=$1",
    [response.source],
  );
  const raw = JSON.parse(gunzipSync(archive.compressed).toString());
  const pools = await accounts(keys);
  const parsed = response.value.data.map((p) => {
    const a = p.attributes,
      relations = p.relationships;
    const original = raw.data.find(
      (x: { attributes: { address: string } }) =>
        x.attributes.address === a.address,
    )?.attributes;
    const mapping =
      original &&
      [
        ["reserve_in_usd", a.reserve_in_usd],
        ["fdv_usd", a.fdv_usd],
        ["market_cap_usd", a.market_cap_usd],
      ].every(([field, value]) =>
        value == null
          ? original[field!] == null
          : new Decimal(original[field!]).eq(value),
      );
    const account = pools.value[keys.indexOf(a.address)],
      bin = Buffer.from(account?.data[0] || "", "base64");
    if (
      !mapping ||
      !account ||
      account.owner !== program ||
      bin.length < 235 ||
      !bin.subarray(0, 8).equals(discriminator)
    )
      throw new Error("POOL_LAYOUT_OR_FIELD_MISMATCH");
    const mints = [keyAt(bin, 73), keyAt(bin, 105)],
      vaults = [keyAt(bin, 137), keyAt(bin, 169)];
    if (
      !mints.includes(relations.base_token.data.id) ||
      !mints.includes(relations.quote_token.data.id) ||
      relations.base_token.data.id === relations.quote_token.data.id
    )
      throw new Error("MINT_PAIR_MISMATCH");
    return {
      pool: a.address,
      name: a.name,
      base: relations.base_token.data.id,
      quote: relations.quote_token.data.id,
      reserve: a.reserve_in_usd,
      cap: a.market_cap_usd,
      fdv: a.fdv_usd,
      mints,
      vaults,
      decimals: [bin[233], bin[234]],
    };
  });
  const lookup = [...new Set(parsed.flatMap((p) => [...p.vaults, ...p.mints]))];
  const tokens = await accounts(lookup, pools.context.slot);
  const tokenPrograms = new Set([
    "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
  ]);
  const report = parsed.map((p) => ({
    ...p,
    vaultBalances: p.vaults.map((v, i) => {
      const vault = tokens.value[lookup.indexOf(v)],
        mint = tokens.value[lookup.indexOf(p.mints[i])];
      const b = Buffer.from(vault?.data[0] || "", "base64"),
        m = Buffer.from(mint?.data[0] || "", "base64");
      if (
        !vault ||
        !mint ||
        !tokenPrograms.has(vault.owner) ||
        vault.owner !== mint.owner ||
        b.length < 165 ||
        m.length < 82 ||
        keyAt(b, 0) !== p.mints[i] ||
        keyAt(b, 32) !== p.pool ||
        m[44] !== p.decimals[i]
      )
        throw new Error("VAULT_OR_MINT_MISMATCH");
      return {
        mint: p.mints[i],
        amount: vaultUnits(b.readBigUInt64LE(64).toString(), m[44]),
        decimals: m[44],
      };
    }),
  }));
  console.log(
    JSON.stringify(
      {
        source: response.source,
        fetched: response.at,
        poolSlot: pools.context.slot,
        tokenSlot: tokens.context.slot,
        missing: keys.filter((k) => !parsed.some((p) => p.pool === k)),
        report,
      },
      null,
      2,
    ),
  );
}
try {
  await check();
} finally {
  await db().end();
}
