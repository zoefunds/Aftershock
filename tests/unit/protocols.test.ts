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
