import { AsyncLocalStorage } from "node:async_hooks";
import { gzipSync } from "node:zlib";
import {
  instructionSchema,
  balanceSchema,
  decodeLiquidityInstructions,
  tokenAccountDeltas,
} from "../domain/decoder";
import { z } from "zod";
import { setTimeout as delay } from "node:timers/promises";
import {
  address,
  signature,
  paged,
  poolSchema,
  liquidity,
  trade,
  candle,
  benchmark,
} from "../domain/schemas";
import { first, hash, health, limit, rows, take, transaction } from "./db";
const root = "/onchain/networks/solana";
export type Packet<T> = { value: T; source: string; at: string };
export class ProviderError extends Error {
  constructor(
    public code: string,
    public retryable = false,
    public retryAfterMs: number | null = null,
  ) {
    super(code);
  }
}
export const requestMeter = new AsyncLocalStorage<{ coingecko: number }>();
const callBudget = new AsyncLocalStorage<{ left: number }>();
export function withinCallBudget<T>(max: number, work: () => Promise<T>) {
  return callBudget.run({ left: max }, work);
}
async function reserve() {
  const budget = callBudget.getStore();
  if (budget && budget.left-- <= 0) throw new ProviderError("PROBE_CALL_LIMIT");
  await transaction(async () => {
    const plan = (
      await first(
        "select limits from provider_health where provider='coingecko'",
      )
    )?.limits;
    await take(
      "cg-minute",
      "minute",
      Math.min(plan?.rpm ?? 500, limit("CG_REQUESTS_PER_MINUTE", 100, 1, 500)),
    );
    await take(
      "cg-day",
      "day",
      Math.floor(limit("CG_DAILY_CREDIT_BUDGET", 10000, 10, 100000) * 0.95),
    );
    await take(
      "cg-month",
      "month",
      Math.floor(
        Math.min(
          plan?.monthly ?? 500000,
          limit("CG_MONTHLY_CREDIT_BUDGET", 400000, 100, 1000000),
        ) * 0.95,
      ),
    );
    if (
      plan?.remaining != null &&
      plan.remaining <= Math.max(1, plan.monthly * 0.05)
    )
      throw new ProviderError("CREDIT_BUDGET");
  });
}
export async function limitedJson(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) throw new ProviderError("EMPTY_RESPONSE");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.length;
      if (size > 4_000_000) {
        await reader.cancel();
        throw new ProviderError("RESPONSE_TOO_LARGE");
      }
      chunks.push(part.value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } finally {
    reader.releaseLock();
  }
}
async function request<T extends z.ZodType>(
  path: string,
  template: string,
  query: Record<string, string | number>,
  schema: T,
): Promise<Packet<z.output<T>>> {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new ProviderError("KEY_REQUIRED");
  if (
    process.env.COINGECKO_BASE_URL &&
    process.env.COINGECKO_BASE_URL !== "https://pro-api.coingecko.com/api/v3"
  )
    throw new ProviderError("UNTRUSTED_CG_HOST");
  const url = new URL("https://pro-api.coingecko.com/api/v3" + path);
  for (const [k, v] of Object.entries(query))
    url.searchParams.set(k, String(v));
  for (let attempt = 1; ; attempt++) {
    await reserve();
    const meter = requestMeter.getStore();
    if (meter) meter.coingecko++;
    let pause = 0;
    try {
      const response = await fetch(url, {
        headers: { accept: "application/json", "x-cg-pro-api-key": key },
        signal: AbortSignal.timeout(12000),
        redirect: "error",
        cache: "no-store",
      });
      if (!response.ok) {
        const retry = response.headers.get("retry-after");
        pause = retry ? Number(retry) * 1000 : 0;
        await response.body?.cancel();
        throw new ProviderError(
          "CG_HTTP_" + response.status,
          response.status === 429 || response.status >= 500,
        );
      }
      const raw = await limitedJson(response);
      const parsed = schema.safeParse(raw);
      if (!parsed.success)
        throw new ProviderError("CG_SCHEMA_" + template.split("/").pop());
      const stored = await first(
        "insert into source_records(provider,endpoint,params,digest) values($1,$2,$3,$4) returning id,fetched_at",
        [
          "coingecko",
          template,
          {
            ...query,
            cursor: query.cursor ? "supplied" : undefined,
            resource: path === template ? undefined : path,
          },
          hash(parsed.data),
        ],
      );
      if (path.startsWith("/onchain/"))
        await rows(
          "insert into market_response_archive(source,compressed) values($1,$2)",
          [stored.id, gzipSync(JSON.stringify(raw), { level: 1 })],
        );
      await health("coingecko", "ok");
      return { value: parsed.data, source: stored.id, at: stored.fetched_at };
    } catch (e) {
      const err =
        e instanceof ProviderError
          ? e
          : new ProviderError("CG_CONNECTION", true);
      await health("coingecko", "error", err.code);
      if (!err.retryable || attempt >= 3 || pause > 4000) throw err;
      await delay(Math.max(pause, 250 * 2 ** attempt + Math.random() * 100));
    }
  }
}
const pending = new Map<string, Promise<Packet<unknown>>>();
let requests = 0;
const waiters: (() => void)[] = [];
async function acquire() {
  if (requests < 4) {
    requests++;
    return;
  }
  await new Promise<void>((resolve) => waiters.push(resolve));
}
function release() {
  const waiter = waiters.shift();
  if (waiter) waiter();
  else requests--;
}
function get<T extends z.ZodType>(
  path: string,
  template: string,
  query: Record<string, string | number>,
  schema: T,
): Promise<Packet<z.output<T>>> {
  const id = hash([path, query]);
  const previous = pending.get(id);
  if (previous) return previous as Promise<Packet<z.output<T>>>;
  const task = (async () => {
    await acquire();
    try {
      return await request(path, template, query, schema);
    } finally {
      release();
      pending.delete(id);
    }
  })();
  pending.set(id, task);
  return task;
}
const poolPath = (p: string) => root + "/pools/" + address.parse(p);
const template = root + "/pools/{pool}";
const poolList = z.object({ data: z.array(poolSchema) });
const dexList = z.object({
  links: z.object({ next: z.string().nullable() }).optional(),
  data: z.array(
    z.object({ id: z.string(), attributes: z.object({ name: z.string() }) }),
  ),
});
export const cg = {
  ping: () => get("/ping", "/ping", {}, z.object({ gecko_says: z.string() })),
  usage: async () => {
    const v = await get(
      "/key",
      "/key",
      {},
      z.object({
        rate_limit_request_per_minute: z.number(),
        monthly_call_credit: z.number(),
        current_remaining_monthly_calls: z.number(),
      }),
    );
    await rows(
      "update provider_health set limits=$1 where provider='coingecko'",
      [
        {
          rpm: v.value.rate_limit_request_per_minute,
          monthly: v.value.monthly_call_credit,
          remaining: v.value.current_remaining_monthly_calls,
        },
      ],
    );
    return v;
  },
  dexes: (page: number) =>
    get(root + "/dexes", root + "/dexes", { page }, dexList),
  dexPools: (dex: string, page = 1) =>
    get(
      root +
        "/dexes/" +
        z
          .string()
          .regex(/^[a-zA-Z0-9_-]{1,100}$/)
          .parse(dex) +
        "/pools",
      root + "/dexes/{dex}/pools",
      { page, sort: "h24_volume_usd_desc" },
      poolList,
    ),
  tokenPools: (mint: string) =>
    get(
      root + "/tokens/" + address.parse(mint) + "/pools",
      root + "/tokens/{mint}/pools",
      { page: 1 },
      poolList,
    ),
  tokenInfo: (mint: string) =>
    get(
      root + "/tokens/" + address.parse(mint) + "/info",
      root + "/tokens/{mint}/info",
      {},
      z.object({
        data: z.object({
          attributes: z.object({
            holders: z
              .object({ count: z.number().int().nonnegative().nullish() })
              .nullish(),
          }),
        }),
      }),
    ),
  discover: (dex: string, page: number) =>
    get(
      "/onchain/pools/megafilter",
      "/onchain/pools/megafilter",
      { networks: "solana", dexes: dex, sort: "h24_volume_usd_desc", page },
      poolList,
    ),
  multi: (p: string[]) =>
    get(
      root +
        "/pools/multi/" +
        z.array(address).min(1).max(30).parse(p).join(","),
      root + "/pools/multi/{addresses}",
      {},
      poolList,
    ),
  liquidity: (p: string, cursor?: string) =>
    get(
      poolPath(p) + "/liquidity_events",
      template + "/liquidity_events",
      { per_page: 50, ...(cursor ? { cursor } : {}) },
      paged(liquidity),
    ),
  trades: (p: string, from: number, to: number, cursor?: string) =>
    get(
      poolPath(p) + "/trades/range",
      template + "/trades/range",
      {
        from,
        to,
        include_anomalous: "true",
        per_page: 300,
        ...(cursor ? { cursor } : {}),
      },
      paged(trade),
    ),
  candles: (p: string, mint: string, before: number, count: number) =>
    get(
      poolPath(p) + "/ohlcv/minute",
      template + "/ohlcv/minute",
      {
        aggregate: 5,
        currency: "usd",
        token: address.parse(mint),
        before_timestamp: before,
        limit: Math.min(count, 1000),
        include_empty_intervals: "false",
      },
      z.object({
        data: z.object({
          attributes: z.object({ ohlcv_list: z.array(candle) }),
        }),
      }),
    ),
  hourly: (p: string, mint: string, before: number) =>
    get(
      poolPath(p) + "/ohlcv/hour",
      template + "/ohlcv/hour",
      {
        aggregate: 1,
        currency: "usd",
        token: address.parse(mint),
        before_timestamp: before,
        limit: 169,
        include_empty_intervals: "false",
      },
      z.object({
        data: z.object({
          attributes: z.object({ ohlcv_list: z.array(candle) }),
        }),
      }),
    ),
  benchmark: (from: number, to: number) =>
    get(
      "/coins/solana/market_chart/range",
      "/coins/solana/market_chart/range",
      { vs_currency: "usd", from, to },
      benchmark,
    ),
};
const txSchema = z.object({
  slot: z.number().int(),
  blockTime: z.number().int().nullable(),
  transaction: z.object({
    signatures: z.array(signature),
    message: z.object({
      accountKeys: z.array(z.union([address, z.object({ pubkey: address })])),
      instructions: z.array(instructionSchema),
    }),
  }),
  meta: z
    .object({
      err: z.unknown(),
      preTokenBalances: z.array(balanceSchema).nullish(),
      postTokenBalances: z.array(balanceSchema).nullish(),
      loadedAddresses: z
        .object({ readonly: z.array(address), writable: z.array(address) })
        .nullish(),
    })
    .nullable(),
});
export function classifyTx(raw: unknown, sig: string, pool: string) {
  const tx = txSchema.nullable().parse(raw);
  const accounts = tx
    ? [
        ...tx.transaction.message.accountKeys.map((k) =>
          typeof k === "string" ? k : k.pubkey,
        ),
        ...(tx.meta?.loadedAddresses?.readonly ?? []),
        ...(tx.meta?.loadedAddresses?.writable ?? []),
      ]
    : [];
  const status = !tx
    ? "unavailable"
    : tx.transaction.signatures[0] !== sig
      ? "mismatch"
      : !tx.meta || tx.meta.err === undefined
        ? "unavailable"
        : tx.meta.err !== null
          ? "found_failed"
          : "found_success";
  return {
    status,
    slot: tx?.slot ?? null,
    time: tx?.blockTime ? new Date(tx.blockTime * 1000).toISOString() : null,
    accounts,
    programs:
      tx?.transaction.message.instructions.flatMap((i) =>
        i.programId ? [i.programId] : [],
      ) ?? [],
    association:
      status === "found_success" && accounts.includes(pool)
        ? "matched"
        : "not_established",
    decoded:
      status === "found_success" && tx
        ? decodeLiquidityInstructions(
            tx.transaction.message.instructions,
            accounts,
            pool,
            tx.meta?.preTokenBalances ?? [],
            tx.meta?.postTokenBalances ?? [],
          )
        : [],
    tokenDeltas:
      status === "found_success" && tx
        ? tokenAccountDeltas(
            accounts,
            tx.meta?.preTokenBalances ?? [],
            tx.meta?.postTokenBalances ?? [],
          )
        : [],
    semantic: "not_checked",
  };
}
export async function rpcEvidence(
  sig: string,
  pool: string,
  deferOnRateLimit = false,
) {
  signature.parse(sig);
  address.parse(pool);
  const url = new URL(
    process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
  );
  if (url.protocol !== "https:" || url.username || url.password)
    throw new ProviderError("RPC_URL_INVALID");
  let result = classifyTx(null, sig, pool);
  try {
    const response = await fetch(url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getTransaction",
        params: [
          sig,
          {
            commitment: "finalized",
            encoding: "jsonParsed",
            maxSupportedTransactionVersion: 1,
          },
        ],
      }),
    });
    if (response.status === 429 && deferOnRateLimit) {
      const header = response.headers.get("retry-after");
      const seconds = Number(header);
      const waitMs =
        header && Number.isFinite(seconds) && seconds >= 0
          ? seconds * 1000
          : header
            ? Math.max(0, Date.parse(header) - Date.now())
            : 60000;
      throw new ProviderError(
        "RATE_LIMIT",
        true,
        Number.isFinite(waitMs) ? waitMs : 60000,
      );
    }
    if (!response.ok) throw new ProviderError("RPC_HTTP_" + response.status);
    const body = z
      .object({ result: txSchema.nullable() })
      .parse(await limitedJson(response));
    result = classifyTx(body.result, sig, pool);
    await health("solana_rpc", "ok");
  } catch (e) {
    await health(
      "solana_rpc",
      "error",
      e instanceof ProviderError ? e.code : "RPC_UNAVAILABLE",
    );
    if (
      deferOnRateLimit &&
      e instanceof ProviderError &&
      e.code === "RATE_LIMIT"
    )
      throw e;
  }
  await transaction(async () => {
    await rows(
      "insert into rpc_transactions(signature,status,slot,block_time,accounts,programs) values($1,$2,$3,$4,$5,$6) on conflict(signature) do update set retrieved_at=now(),status=excluded.status,slot=excluded.slot,block_time=excluded.block_time,accounts=excluded.accounts,programs=excluded.programs where excluded.status='found_success' or rpc_transactions.status<>'found_success'",
      [
        sig,
        result.status,
        result.slot,
        result.time,
        result.accounts,
        result.programs,
      ],
    );
    for (const instruction of result.decoded)
      await rows(
        "insert into decoded_liquidity(signature,pool,ordinal,program,instruction,kind,version,vaults,direction_matched) select $1,$2,$3,$4,$5,$6,$7,$8,$9 where exists(select 1 from pools where address=$2) on conflict do nothing",
        [
          sig,
          pool,
          instruction.ordinal,
          instruction.program,
          instruction.instruction,
          instruction.kind,
          instruction.version,
          JSON.stringify(instruction.vaults),
          instruction.directionMatched,
        ],
      );
    if (result.status === "found_success")
      await rows("delete from rpc_token_deltas where signature=$1", [sig]);
    for (const delta of result.tokenDeltas)
      await rows(
        `insert into rpc_token_deltas(signature,account,mint,owner,token_program,raw_before,raw_after,delta_raw,decimals,decoder_version)
       values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       on conflict(signature,account,mint) do update set checked_at=now(),owner=excluded.owner,token_program=excluded.token_program,
       raw_before=excluded.raw_before,raw_after=excluded.raw_after,delta_raw=excluded.delta_raw,decimals=excluded.decimals,
       decoder_version=excluded.decoder_version`,
        [
          sig,
          delta.account,
          delta.mint,
          delta.owner,
          delta.tokenProgram,
          delta.rawBefore,
          delta.rawAfter,
          delta.deltaRaw,
          delta.decimals,
          delta.version,
        ],
      );
    if (result.status === "found_success")
      await rows(
        "update rpc_transactions set token_balances_checked_at=now(),token_balance_count=$2 where signature=$1",
        [sig, result.tokenDeltas.length],
      );
  });
  return result;
}
