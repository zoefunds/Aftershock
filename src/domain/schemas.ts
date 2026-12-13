import { z } from "zod";
import bs58 from "bs58";
import Decimal from "decimal.js";
const base58 = (bytes: number) =>
  z
    .string()
    .max(bytes * 2)
    .refine((s) => {
      try {
        return bs58.decode(s).length === bytes;
      } catch {
        return false;
      }
    }, "Invalid base58 length");
export const address = base58(32),
  signature = base58(64);
export const decimal = z
  .union([
    z
      .string()
      .max(512)
      .regex(/^\d+(\.\d+)?(e[+-]?\d{1,3})?$/i),
    z
      .number()
      .nonnegative()
      .refine(
        (n) => !Number.isInteger(n) || Number.isSafeInteger(n),
        "Unsafe numeric integer",
      ),
  ])
  .transform((v) => new Decimal(v))
  .refine(
    (v) => v.isFinite() && Math.abs(v.e) <= 255,
    "Unsupported decimal exponent",
  )
  .transform((v) => v.toString());
const optionalNumber = decimal.nullish().transform((v) => v ?? null);
const time = z.iso.datetime({ offset: true });
const tokenId = z
  .string()
  .startsWith("solana_")
  .transform((x) => x.slice(7))
  .pipe(address);
const relation = <T extends z.ZodType>(type: T) =>
  z.object({ data: z.object({ id: type }) });
export const poolSchema = z.object({
  attributes: z.object({
    address,
    name: z.string().max(500),
    pool_created_at: time.nullish(),
    base_token_price_usd: optionalNumber,
    reserve_in_usd: optionalNumber,
    market_cap_usd: optionalNumber,
    fdv_usd: optionalNumber,
    price_change_percentage: z
      .object({
        h24: z
          .union([z.number(), z.string().regex(/^-?\d+(?:\.\d+)?$/)])
          .nullish(),
      })
      .nullish(),
    volume_usd: z.object({ h24: optionalNumber }),
    transactions: z
      .object({
        h24: z
          .object({
            buys: z.number().int().nonnegative(),
            sells: z.number().int().nonnegative(),
          })
          .passthrough(),
      })
      .optional(),
  }),
  relationships: z.object({
    base_token: relation(tokenId),
    quote_token: relation(tokenId),
    dex: relation(z.string().max(100)),
  }),
});
const observation = z.object({
  tx_hash: signature,
  tx_from_address: address.nullish(),
  block_timestamp: time,
  volume_in_usd: optionalNumber,
});
export const liquidity = z.object({
  id: z.string().min(1).max(600),
  attributes: observation.extend({
    block_number: z.number().int().safe(),
    kind: z.enum(["add", "remove"]),
    base_token_address: address,
    quote_token_address: address,
    base_token_amount: decimal,
    quote_token_amount: decimal,
    base_token_price_in_usd: optionalNumber,
    quote_token_price_in_usd: optionalNumber,
  }),
});
export const trade = z.object({
  id: z.string().min(1).max(600),
  attributes: observation.extend({
    from_token_address: address,
    to_token_address: address,
    from_token_amount: decimal,
    to_token_amount: decimal,
    is_anomalous: z.boolean().nullish(),
  }),
});
export const paged = <T extends z.ZodType>(item: T) =>
  z.object({
    data: z.array(item),
    meta: z.object({ next_cursor: z.string().max(4000).nullable() }),
  });
export const candle = z
  .tuple([
    z.number().int().positive(),
    decimal,
    decimal,
    decimal,
    decimal,
    decimal,
  ])
  .refine(
    ([, o, h, l, c]) =>
      new Decimal(l).gt(0) &&
      new Decimal(l).lte(Decimal.min(o, c)) &&
      new Decimal(h).gte(Decimal.max(o, c)),
    "Invalid OHLC relationship",
  );
export const benchmark = z.object({
  prices: z.array(z.tuple([z.number().int(), decimal])),
});
