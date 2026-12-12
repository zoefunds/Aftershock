import { z } from "zod";
import { address } from "../domain/schemas";
import { rows } from "./db";
import { limitedJson, ProviderError } from "./provider";
// Published deployment addresses; see docs/API_CAPABILITIES.md for official sources.
export const programs: Record<string, string> = {
  "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8": "Raydium AMM v4",
  CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C: "Raydium CPMM",
  CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK: "Raydium CLMM",
  whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc: "Orca Whirlpool",
  Eo7WjKq67rjJQSZxS6z3YkapzY3eMj6Xy8X5EQVn5UaB: "Meteora DAMM v1",
  LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo: "Meteora DLMM",
  cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG: "Meteora DAMM v2",
};
export async function verifyPoolPrograms() {
  const pools = await rows(
    "select p.address from pools p left join pool_programs r on r.pool=p.address where r.pool is null or r.checked_at<now()-interval '7 days' order by p.active desc,p.discovered_at desc,p.address limit 100",
  );
  if (!pools.length) return;
  const url = new URL(
    process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
  );
  if (url.protocol !== "https:" || url.username || url.password)
    throw new ProviderError("RPC_URL_INVALID");
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(12000),
    redirect: "error",
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getMultipleAccounts",
      params: [
        pools.map((p) => p.address),
        {
          encoding: "base64",
          commitment: "finalized",
          dataSlice: { offset: 0, length: 0 },
        },
      ],
    }),
  });
  if (!res.ok) throw new ProviderError("RPC_HTTP_" + res.status, true);
  const { result } = z
    .object({
      result: z.object({
        context: z.object({ slot: z.number().int().safe() }),
        value: z.array(
          z.object({ owner: address, executable: z.boolean() }).nullable(),
        ),
      }),
    })
    .parse(await limitedJson(res));
  if (result.value.length !== pools.length)
    throw new ProviderError("RPC_ACCOUNT_COUNT");
  const owners = result.value.flatMap((account, i) =>
    account && !account.executable
      ? [{ pool: pools[i].address, program: account.owner }]
      : [],
  );
  await rows(
    `insert into pool_programs(pool,program,slot,decoder_version) select x.pool,x.program,$2,'account-owner/1' from jsonb_to_recordset($1) x(pool text,program text) on conflict(pool) do update set program=excluded.program,slot=excluded.slot,checked_at=now(),decoder_version=excluded.decoder_version`,
    [JSON.stringify(owners), result.context.slot],
  );
}
