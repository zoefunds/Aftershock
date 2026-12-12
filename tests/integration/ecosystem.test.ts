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

it("labels real coverage and queued work independently of event eligibility", async () => {
  const { collectPoolHistory, poolPriceHistory } =
    await import("../../src/server/pool-history");
  const { enqueue } = await import("../../src/server/queue");
  const { bars } = await import("../../src/server/read");
  const pool = key(2),
    mint = key(12),
    hi = Math.floor(Date.now() / 3600000) * 3600;
  let calls = 0;
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    if (new URL(input.toString()).pathname.endsWith("/ohlcv/hour")) {
      calls++;
      return Response.json({
        data: { attributes: { ohlcv_list: [[hi - 3600, 1, 2, 1, 2, 10]] } },
      });
    }
    return syntheticFetch(input);
  });
  await discover(iso(fixtureTime + 3600));
  await enqueue("market_trades", "coverage:trade", { pool });
  await Promise.all([
    collectPoolHistory(pool, mint),
    collectPoolHistory(pool, mint),
  ]);
  const history = await poolPriceHistory(pool, mint);
  expect(calls).toBe(1);
  expect(
    (await first("select state from pool_history_checks where pool=$1", [pool]))
      .state,
  ).toBe("available");
  expect(history).toMatchObject({ interval: 3600, points: [{ value: "2" }] });
  expect(await bars(pool, iso(hi - 7200), iso(hi))).toEqual([]);
  const states = Object.fromEntries(
    (await poolCapabilities(pool))!.capabilities,
  );
  expect(states).toMatchObject({
    "Historical price": "Available",
    "Historical trades": "Queued",
    "Migration evidence": "No matching event pair",
    "Matched event studies": "No qualifying event",
    "RPC transaction association": "No linked transaction",
  });
  vi.stubGlobal("fetch", async () =>
    Response.json({ data: { attributes: { ohlcv_list: [] } } }),
  );
  const quiet = await poolPriceHistory(key(3), key(13));
  expect(quiet).toMatchObject({ interval: 0, state: "no_observations" });
  expect(quiet.points.length).toBeGreaterThan(0);
  expect(
    Object.fromEntries((await poolCapabilities(key(3)))!.capabilities)[
      "Historical price"
    ],
  ).toBe("No candles in window");
});

it("requires sufficient observed protocol coverage to create a resilience edition", async () => {
  await expect(freezeMarkets("resilience")).rejects.toThrow(
    "RESILIENCE_COVERAGE_REQUIRED",
  );
  expect(
    (
      await first(
        "select count(*) n from market_studies where kind='resilience'",
      )
    ).n,
  ).toBe("0");
});

it("collects overlapping price windows once and keeps independent requests due", async () => {
  const { enqueue } = await import("../../src/server/queue");
  const { workOne } = await import("../../src/server/worker");
  const hi = Math.floor(fixtureTime / 300) * 300,
    pool = key(2),
    mint = key(12);
  let calls = 0;
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    calls++;
    return syntheticFetch(input);
  });
  const jobs = await Promise.all(
    [0, 1].map((i) =>
      enqueue("peer_history", "batch-price-" + i, {
        pool,
        mint,
        lo: String(hi - 600 - i * 300),
        hi: String(hi),
      }),
    ),
  );
  const different = await enqueue(
    "peer_history",
    "batch-different",
    { pool: key(3), mint: key(13), lo: String(hi - 600), hi: String(hi) },
    9,
  );
  expect((await workOne(["peer_history"]))?.status).toBe("done");
  expect(calls).toBe(1);
  expect(
    (
      await rows("select status from jobs where id=any($1)", [
        jobs.map((j) => j.id),
      ])
    ).map((j) => j.status),
  ).toEqual(["done", "done"]);
  expect(
    (await first("select status from jobs where id=$1", [different.id])).status,
  ).toBe("queued");
  expect(
    (
      await first(
        "select count(*) n from job_runs where job=any($1) and status='done'",
        [jobs.map((j) => j.id)],
      )
    ).n,
  ).toBe("2");
});

it("preserves retry capacity when quota defers a held job", async () => {
  const { enqueue, lease, deferBudget } =
    await import("../../src/server/queue");
  const { id } = await enqueue("health", "budget-retry-test", {}, -10);
  const held = await lease(["health"]);
  expect(held?.id).toBe(id);
  const resume = new Date(Date.now() + 3600000);
  await deferBudget(held!, "CREDIT_BUDGET", resume);
  expect(
    await first(
      "select status,attempts-retry_base remaining_attempts_used,run_after from jobs where id=$1",
      [id],
    ),
  ).toMatchObject({
    status: "queued",
    remaining_attempts_used: 0,
    run_after: resume.toISOString(),
  });
  expect(
    (await first("select status from job_runs where job=$1", [id])).status,
  ).toBe("deferred");
});
