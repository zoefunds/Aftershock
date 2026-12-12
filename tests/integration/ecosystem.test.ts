import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { isolatedDatabase } from "../database";
import { db, migrate, rows, first } from "../../src/server/db";
import { discover, iso } from "../../src/server/ingestion";
import { key, fixtureTime, syntheticFetch } from "../fixtures";
import {
  ecosystemSummary,
  marketList,
  poolCapabilities,
  tokenMarkets,
} from "../../src/server/ecosystem";
import {
  freezeMarkets,
  marketReport,
  publishMarkets,
  verifyMarketStudy,
} from "../../src/server/market-study";
let testDb: Awaited<ReturnType<typeof isolatedDatabase>>;
beforeAll(async () => {
  testDb = await isolatedDatabase();
  await migrate();
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await db().end();
  await testDb.dispose();
});
it("discovers new protocols, isolates failure, deduplicates shared pools and freezes a comparative study", async () => {
  const base = (
    await (
      await syntheticFetch(
        "https://pro-api.coingecko.com/api/v3/onchain/networks/solana/dexes/pumpswap/pools",
      )
    ).json()
  ).data;
  const sister = structuredClone(base[0]);
  sister.attributes.address = key(92);
  sister.relationships.dex.data.id = "new-venue";
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const u = new URL(input.toString());
    if (u.pathname.endsWith("/dexes"))
      return Response.json({
        data: ["pumpswap", "new-venue", "broken"].map((id) => ({
          id,
          attributes: { name: id },
        })),
        links: { next: null },
      });
    if (u.pathname.includes("/dexes/new-venue/"))
      return Response.json({ data: [sister, sister] });
    if (u.pathname.includes("/dexes/broken/"))
      return new Response(null, { status: 403 });
    return syntheticFetch(input);
  });
  const result = await discover(iso(fixtureTime + 3000));
  expect(result).toMatchObject({
    protocols: 2,
    discovered: 6,
    failures: ["broken"],
  });
  expect(
    (await first("select discovery_state from protocols where id='broken'"))
      .discovery_state,
  ).toBe("Temporarily degraded");
  const summary = await ecosystemSummary();
  expect(summary.pools).toBe(6);
  expect(Number(summary.reserve)).toBe(240000);
  expect(summary.tokens).toBe(6);
  expect((await tokenMarkets(key(11))).pools).toHaveLength(2);
  expect(await marketList({ dex: "new-venue" })).toHaveLength(1);
  expect((await poolCapabilities(key(92)))?.capabilities).toContainEqual([
    "Direct liquidity events",
    "Unsupported",
  ]);
  const id = await freezeMarkets("activity");
  expect(await marketReport(id)).toBeUndefined();
  const draft = await marketReport(id, true);
  expect(draft.result.eligible).toBe(6);
  expect(draft.result.groups).toHaveLength(2);
  expect((await verifyMarketStudy(id)).digest).toBe(draft.result_digest);
  await expect(publishMarkets(id, draft.result_digest, false)).rejects.toThrow(
    "REVIEW_REQUIRED",
  );
  await publishMarkets(id, draft.result_digest, true);
  expect((await marketReport(id)).published_at).toBeTruthy();
  await expect(
    rows("update market_studies set result='{}' where id=$1", [id]),
  ).rejects.toThrow("Frozen");
});
