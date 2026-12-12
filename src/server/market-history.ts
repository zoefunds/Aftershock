import { cg } from "./provider";
import { saveMarkets, storeTrades } from "./ingestion";
import { rows } from "./db";
export async function tokenContext(mint: string) {
  const related = await cg.tokenPools(mint);
  await saveMarkets(
    related.value.data
      .filter((p) =>
        [
          p.relationships.base_token.data.id,
          p.relationships.quote_token.data.id,
        ].includes(mint),
      )
      .map((p) => ({ p, source: related.source, at: related.at })),
  );
  const info = await cg.tokenInfo(mint);
  const holders = info.value.data.attributes.holders?.count;
  await rows(
    "insert into holder_observations(mint,observed_at,holders,source) values($1,$2,$3,$4) on conflict do nothing",
    [mint, info.at, holders ?? null, info.source],
  );
}
export async function sampleTrades(pool: string, hi: number) {
  await storeTrades(pool, hi - 300, hi);
}
