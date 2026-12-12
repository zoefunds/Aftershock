import { expect, it } from "vitest";
import { classifyMigration } from "../../src/domain/migration";
import { protocolAdapter, documentsEvents } from "../../src/server/protocols";
it("keeps newly discovered protocols usable for market history without asserting liquidity semantics", () => {
  const dex = protocolAdapter("future-exchange", "Future Exchange");
  expect(dex.id).toBe("future-exchange");
  expect(() => dex.events("ordinary-transfer")).toThrow("EVENTS_UNSUPPORTED");
  expect(documentsEvents("Meteora DAMM V2")).toBe(true);
  expect(documentsEvents("Meteora DLMM")).toBe(false);
});
it("quantifies matching token legs without verifying migration from amount and timing", () => {
  const pair = {
    sameMint: true,
    seconds: 35,
    outAmount: "100",
    inAmount: "98",
    sameAuthority: true,
  };
  expect(classifyMigration(pair)).toBe("Strong migration candidate");
  expect(classifyMigration({ ...pair, sameAuthority: false })).toBe(
    "Possible migration",
  );
  for (const v of [
    { sameMint: false },
    { seconds: -1 },
    { seconds: 1801 },
    { outAmount: null },
    { inAmount: "2" },
  ])
    expect(classifyMigration({ ...pair, ...v })).toBe("Insufficient evidence");
});
import {
  summarizeMarkets,
  type MarketInput,
} from "../../src/domain/market-study";
it("keeps unpriced pools outside paired denominators and computes base-mint reserve concentration", () => {
  const market: MarketInput = {
    pool: "p",
    dex: "a",
    mint: "m",
    quote: "q",
    name: "M",
    source: "s",
    captured: "2026-12-12T00:00:00Z",
    reserve: "20",
    volume: "5",
  };
  const r = summarizeMarkets(
    [
      market,
      { ...market, pool: "s", dex: "b", reserve: "80" },
      { ...market, pool: "t", volume: null },
    ],
    "fragmentation",
  );
  expect(r.excluded).toBe(1);
  expect(r.totalReserve).toBe("100");
  expect(r.groups[0].hhi).toBe("0.68");
  expect(r.groups[0].protocols).toBe(2);
});
