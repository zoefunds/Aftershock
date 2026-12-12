import { cg } from "./provider";
import { saveMarkets, storeTrades } from "./ingestion";
import { first, rows, transaction } from "./db";
export async function refreshRelatedMarkets(mint: string) {
  const known = await first(
    "select 1 from token_pool_checks where mint=$1 and checked_at>now()-interval '24 hours'",
    [mint],
  );
  if (known) return;

  const related = await cg.tokenPools(mint);
  await transaction(async () => {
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
    await rows(
      "insert into token_pool_checks(mint,source_id,checked_at) values($1,$2,$3) on conflict(mint) do update set source_id=excluded.source_id,checked_at=excluded.checked_at where excluded.checked_at>token_pool_checks.checked_at",
      [mint, related.source, related.at],
    );
  });
}
export async function tokenContext(mint: string) {
  await refreshRelatedMarkets(mint);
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
