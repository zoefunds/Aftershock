import { decodeLiquidityInstructions } from "../domain/decoder";
import { cg, ProviderError, rpcEvidence } from "./provider";
import { rows } from "./db";

// Provider documents direct event history only for these implementations.
export function documentsEvents(name: string) {
  return ["pumpswap", "meteoradammv2"].includes(
    name.toLowerCase().replace(/[^a-z0-9]/g, ""),
  );
}
export function liquidityRequestFailure(
  protocol: string | undefined,
  cursor: boolean,
) {
  if (protocol && !documentsEvents(protocol)) return "EVENTS_UNSUPPORTED";
  return cursor
    ? "CG_LIQUIDITY_CURSOR_REJECTED"
    : "CG_LIQUIDITY_REQUEST_REJECTED";
}
export function protocolAdapter(id: string, name: string, provider = cg) {
  return {
    id,
    name,
    discover: (page = 1) => provider.dexPools(id, page),
    pool: (address: string) => provider.multi([address]),
    related: provider.tokenPools,
    history: provider.candles,
    trades: provider.trades,
    verify: rpcEvidence,
    decode: decodeLiquidityInstructions,
    events: (pool: string, cursor?: string) => {
      if (!documentsEvents(name)) throw new ProviderError("EVENTS_UNSUPPORTED");
      return provider.liquidity(pool, cursor);
    },
  };
}
export async function directory() {
  const protocols = new Map<string, ReturnType<typeof protocolAdapter>>();
  for (let page = 1; page <= 16; page++) {
    const packet = await cg.dexes(page);
    await rows(
      `insert into protocols(id,name,directory_source,seen_at)
      select x->>'id',x->'attributes'->>'name',$2,$3 from jsonb_array_elements($1::jsonb) x
      on conflict(id) do update set name=excluded.name,directory_source=excluded.directory_source,seen_at=excluded.seen_at`,
      [JSON.stringify(packet.value.data), packet.source, packet.at],
    );
    for (const d of packet.value.data)
      protocols.set(d.id, protocolAdapter(d.id, d.attributes.name));
    if (!packet.value.links?.next) break;
  }
  if (!protocols.size) throw new ProviderError("DEX_DIRECTORY_EMPTY");
  return [...protocols.values()];
}
