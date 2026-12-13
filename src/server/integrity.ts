import { first, rows } from "./db";
import { address } from "../domain/schemas";

export const valuationMethod = "valuation-screen/1";
export const reasons: Record<string, string> = {
  BASE_PRICE_DIVERGENCE:
    "The provider’s base-token price differs by more than 10× from a recent closed candle for the same pool and mint.",
  RESERVE_CONTEXT:
    "The reported event value exceeds 10× a reserve observation from the preceding hour. That earlier reserve is context only.",
  LEG_TOTAL:
    "The reported USD total differs from the sum of both provider-priced token legs by more than 1% and one cent.",
  MINT_IDENTITY:
    "The reported token mints differ from this pool’s registered base or quote mint.",
};
export function eventValuation(id: string) {
  return first(
    `select v.*,s.fetched_at,s.digest,s.endpoint,i.t0 from investigations i join event_valuations v using(pool,provider_id) join source_records s on s.id=v.source_id where i.id=$1`,
    [id],
  );
}
export async function integritySample(q: Record<string, string>) {
  const conditions = ["v.t>=now()-make_interval(hours=>$1)"];
  const args: (string | number)[] = [q.period === "24h" ? 24 : 168];
  function filter(expr: string, value: string) {
    args.push(value);
    conditions.push(expr.replaceAll("?", "$" + args.length));
  }
  if (q.dex) filter("v.dex=?", q.dex.slice(0, 100));
  if (q.pool)
    filter("v.pool=?", address.safeParse(q.pool).success ? q.pool : "invalid");
  if (q.mint)
    filter(
      "(?=v.base_mint or ?=v.quote_mint)",
      address.safeParse(q.mint).success ? q.mint : "invalid",
    );
  if (q.status) filter("v.valuation_status=?", q.status.slice(0, 30));
  if (q.category) filter("?=any(v.flags)", q.category.slice(0, 30));
  if (q.kind) filter("v.kind=?", q.kind.slice(0, 10));
  if (q.usd)
    filter(
      "v.usd>=?::numeric",
      /^\d{1,18}(\.\d{1,8})?$/.test(q.usd) ? q.usd : "1e100",
    );
  if (q.evidence === "matched")
    conditions.push(
      "exists(select 1 from decoded_liquidity d where d.pool=v.pool and d.signature=v.signature and d.direction_matched)",
    );
  const where = conditions.join(" and ");
  const [summary, items, categories] = await Promise.all([
    rows(
      `select dex,count(*)::int observations,count(*) filter(where valuation_status='Validated')::int validated,count(*) filter(where valuation_status='Flagged')::int flagged,count(*) filter(where valuation_status='Missing')::int missing,count(*) filter(where valuation_status='Provider-reported')::int reported,sum(usd) raw,sum(usd) filter(where valuation_status<>'Flagged') screened,sum(reconciled_usd) filter(where valuation_status='Validated') reconciled,max(t) latest from event_valuations v where ${where} group by dex order by sum(usd) desc nulls last`,
      args,
    ),
    rows(
      `select v.pool,v.provider_id,v.t,v.name,v.dex,v.usd,v.flags,v.valuation_status,v.kind,v.signature,i.id from event_valuations v left join investigations i using(pool,provider_id) where ${where} order by (v.valuation_status='Flagged') desc,v.usd desc nulls last,v.t desc,v.pool,v.provider_id limit 50`,
      args,
    ),
    rows<{ flag: string; observations: number }>(
      `select flag,count(*)::int observations from event_valuations v cross join lateral unnest(v.flags) flag where ${where} group by flag order by count(*) desc,flag`,
      args,
    ),
  ]);
  return { summary, items, categories };
}
