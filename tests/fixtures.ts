// Synthetic contract inputs. This module is imported exclusively by isolated tests.
import bs58 from "bs58";
import { iso } from "../src/server/ingestion";
export const key = (n: number, bytes = 32) =>
  bs58.encode(new Uint8Array(bytes).fill(n));
export const fixtureTime = Math.floor(Date.now() / 300000) * 300 - 3600;
const pool = (n: number) => ({
  id: "solana_" + key(n),
  attributes: {
    address: key(n),
    name: "Synthetic " + n + " / SOL",
    pool_created_at: iso(fixtureTime - 86400),
    base_token_price_usd: "1",
    reserve_in_usd: "40000",
    volume_usd: { h24: "10000" },
    transactions: { h24: { buys: 30, sells: 32 } },
  },
  relationships: {
    base_token: { data: { id: "solana_" + key(n + 10) } },
    quote_token: { data: { id: "solana_" + key(50) } },
    dex: { data: { id: "pumpswap" } },
  },
});
const item = (i: number, kind: string, t: number, usd: string) => ({
  id: "synthetic-" + i,
  attributes: {
    tx_hash: key(79, 64),
    tx_from_address: key(61),
    block_timestamp: iso(t),
    volume_in_usd: usd,
    block_number: 100,
    kind,
    base_token_address: key(11),
    quote_token_address: key(50),
    base_token_amount: "100",
    quote_token_amount: "20",
    base_token_price_in_usd: "1",
    quote_token_price_in_usd: "100",
  },
});
export async function syntheticFetch(input: RequestInfo | URL) {
  const u = new URL(input.toString()),
    path = u.pathname,
    query = u.searchParams;
  let payload: unknown;
  if (u.hostname === "api.mainnet-beta.solana.com")
    payload = {
      jsonrpc: "2.0",
      id: 1,
      result: {
        slot: 100,
        blockTime: fixtureTime,
        transaction: {
          signatures: [key(79, 64)],
          message: { accountKeys: [{ pubkey: key(1) }], instructions: [] },
        },
        meta: { err: null },
      },
    };
  else if (u.hostname !== "pro-api.coingecko.com")
    throw new Error("UNEXPECTED_TEST_HOST");
  else if (path.endsWith("/ping")) payload = { gecko_says: "test" };
  else if (path.endsWith("/key"))
    payload = {
      rate_limit_request_per_minute: 500,
      monthly_call_credit: 500000,
      current_remaining_monthly_calls: 499000,
    };
  else if (path.endsWith("/dexes"))
    payload = { data: [{ id: "pumpswap", attributes: { name: "PumpSwap" } }] };
  else if (
    path.endsWith("/megafilter") ||
    path.endsWith("/dexes/pumpswap/pools")
  )
    payload = { data: [1, 2, 3, 4, 5].map(pool) };
  else if (path.endsWith("/liquidity_events")) {
    const treated = path.includes("/" + key(1) + "/");
    payload = treated
      ? query.has("cursor")
        ? {
            data: [
              item(1, "remove", fixtureTime, "10000"),
              item(2, "remove", fixtureTime - 30, "8000"),
            ],
            meta: { next_cursor: null },
          }
        : {
            data: [
              item(3, "add", fixtureTime + 500, "12000"),
              item(1, "remove", fixtureTime, "10000"),
            ],
            meta: { next_cursor: "opaque+/=" },
          }
      : { data: [], meta: { next_cursor: null } };
  } else if (path.endsWith("/ohlcv/minute")) {
    const end = Math.floor(Number(query.get("before_timestamp")) / 300) * 300;
    payload = {
      data: {
        attributes: {
          ohlcv_list: Array.from(
            { length: Number(query.get("limit")) },
            (_, i) => {
              const t = end - i * 300,
                c =
                  path.includes("/" + key(1) + "/") && t >= fixtureTime
                    ? 0.6
                    : 1;
              return [t, c, c, c, c, 100];
            },
          ),
        },
      },
    };
  } else if (path.endsWith("/trades/range"))
    payload = { data: [], meta: { next_cursor: null } };
  else if (path.endsWith("/market_chart/range")) {
    const lo = Number(query.get("from")),
      hi = Number(query.get("to"));
    payload = {
      prices: Array.from(
        { length: Math.floor((hi - lo) / 300) + 1 },
        (_, i) => [(lo + i * 300) * 1000, 100],
      ),
    };
  } else throw new Error("UNEXPECTED_TEST_PATH");
  return Response.json(payload);
}
