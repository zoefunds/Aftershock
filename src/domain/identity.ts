import Decimal from "decimal.js";
const references: Record<string, { name: string; source: string }> = {
  So11111111111111111111111111111111111111112: {
    name: "Wrapped SOL",
    source: "https://solana.com/docs/tokens/basics/sync-native",
  },
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: {
    name: "USDC",
    source: "https://developers.circle.com/stablecoins/usdc-contract-addresses",
  },
};
export function mintIdentity(mint: string, symbol: string) {
  const folded = symbol.normalize("NFKC");
  const lookalike =
    folded !== symbol ||
    (/[\p{Script=Latin}]/u.test(symbol) &&
      /[\p{Script=Greek}\p{Script=Cyrillic}]/u.test(symbol)) ||
    /[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(symbol);
  return { reference: references[mint] ?? null, lookalike };
}
export function marketFlags(p: {
  reserve?: string | null;
  volume?: string | null;
  market_cap?: string | null;
  fdv?: string | null;
}) {
  const flags: string[] = [];
  if (p.reserve && new Decimal(p.reserve).gte("100000000"))
    flags.push("Reported reserve ≥ $100M");
  if (p.market_cap && new Decimal(p.market_cap).gte("100000000000"))
    flags.push("Reported market cap ≥ $100B");
  if (
    p.market_cap &&
    p.fdv &&
    new Decimal(p.market_cap).gt(new Decimal(p.fdv).mul("1.05"))
  )
    flags.push("Market cap exceeds FDV by over 5%");
  if (
    p.reserve &&
    p.volume &&
    new Decimal(p.reserve).gt(0) &&
    new Decimal(p.volume).gt(new Decimal(p.reserve).mul(100))
  )
    flags.push("24h volume exceeds 100× reserves");
  return flags;
}
