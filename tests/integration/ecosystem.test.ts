import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { isolatedDatabase } from "../database";
import { db, migrate, rows, first } from "../../src/server/db";
import { discover, iso } from "../../src/server/ingestion";
import { key, fixtureTime, syntheticFetch } from "../fixtures";
import {
  ecosystemSummary,
  marketList,
  marketPage,
  tokenDirectory,
  poolCapabilities,
  poolOnchainInstructions,
  tokenMarkets,
  migrations,
} from "../../src/server/ecosystem";
import {
  freezeMarkets,
  publicMarketPreview,
  publicResiliencePreview,
  publicLifecyclePreview,
  marketReport,
  marketReports,
  publishMarkets,
  verifyMarketStudy,
} from "../../src/server/market-study";
let testDb: Awaited<ReturnType<typeof isolatedDatabase>>;
beforeAll(async () => {
  testDb = await isolatedDatabase();
  await migrate();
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
  expect(await tokenMarkets(key(11))).toMatchObject({
    counts: { total: 2, protocols: 2 },
    pools: [{ address: expect.any(String) }, { address: expect.any(String) }],
  });
  expect(await marketList({ dex: "new-venue" })).toHaveLength(1);
  const editionsBeforePreview = await first<{ n: number }>(
    "select count(*)::int n from market_studies",
  );
  const publicPreview = await publicMarketPreview("activity");
  expect(publicPreview?.result).toMatchObject({ eligible: 6, protocols: 2 });
  expect((await publicResiliencePreview()).result).toMatchObject({
    kind: "resilience",
    retained: 0,
  });
  expect(
    (await first<{ n: number }>("select count(*)::int n from market_studies"))
      ?.n,
  ).toBe(editionsBeforePreview?.n);
  expect((await poolCapabilities(key(92)))?.capabilities).toContainEqual([
    "Direct liquidity events",
    "Unsupported",
  ]);
  const id = await freezeMarkets("activity");
  expect(await marketReport(id)).toBeUndefined();
  const draft = await marketReport(id, true);
  if (draft.result.kind === "lifecycle") throw new Error("Unexpected edition");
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
  const briefId = await freezeMarkets("brief");
  const brief = await marketReport(briefId, true);
  expect(brief.result).toMatchObject({
    kind: "brief",
    method: "market-brief/2",
    selected: 6,
    eligible: 6,
    sensitivity: { raw: { n: 6 }, withoutLargest: { n: 5 } },
  });
  expect((await verifyMarketStudy(briefId)).digest).toBe(brief.result_digest);
  await publishMarkets(briefId, brief.result_digest, true);
  expect((await marketReport(briefId)).published_at).toBeTruthy();
});

it("requires matching finalized pool receipts before calling a migration candidate strong", async () => {
  const poolRows = await rows<{ address: string; source_id: string }>(
    "select address,source_id from pools where mint=$1 order by address limit 2",
    [key(11)],
  );
  expect(poolRows).toHaveLength(2);
  const [out, into] = poolRows;
  const withdrawal = key(241, 64),
    deposit = key(242, 64);
  await rows(
    `insert into liquidity_events(pool,provider_id,signature,actor,t,kind,usd,base_mint,base_amount,source_id)
     values($1,'migration-out-test',$2,$3,now()-interval '10 minutes','remove',100,$4,100,$5),
           ($6,'migration-in-test',$7,$3,now()-interval '9 minutes','add',98,$4,98,$8)`,
    [
      out.address,
      withdrawal,
      key(151),
      key(11),
      out.source_id,
      into.address,
      deposit,
      into.source_id,
    ],
  );
  await rows(
    "insert into rpc_transactions(signature,status,accounts,programs) values($1,'found_success',$2,array[]::text[]),($3,'found_success',$4,array[]::text[])",
    [withdrawal, [out.address], deposit, [into.address]],
  );
  try {
    const strong = (await migrations("", 24)).find((v) => v.ws === withdrawal);
    expect(strong).toMatchObject({
      classification: "Strong migration candidate",
      withdrawal_receipt: true,
      deposit_receipt: true,
      withdrawal_source: out.source_id,
      deposit_source: into.source_id,
    });
    expect(strong?.shared_token_account).toBeNull();
    const sharedAccount = key(152);
    await rows(
      `insert into rpc_token_deltas(signature,account,mint,owner,raw_before,raw_after,delta_raw,decimals,decoder_version)
       values($1,$3,$4,$5,0,100000000,100000000,6,'rpc-token-balance/1'),
             ($2,$3,$4,$5,100000000,2000000,-98000000,6,'rpc-token-balance/1')`,
      [withdrawal, deposit, sharedAccount, key(11), key(151)],
    );
    const withAccount = (await migrations("", 24)).find(
      (v) => v.ws === withdrawal,
    );
    expect(withAccount?.shared_token_account).toBe(sharedAccount);
    await rows(
      "update rpc_transactions set accounts=array[]::text[] where signature=$1",
      [deposit],
    );
    const partial = (await migrations("", 24)).find((v) => v.ws === withdrawal);
    expect(partial).toMatchObject({
      classification: "Possible migration",
      withdrawal_receipt: true,
      deposit_receipt: false,
    });
    await rows("update rpc_transactions set accounts=$2 where signature=$1", [
      deposit,
      [into.address],
    ]);
    await rows(
      "update liquidity_events set actor='' where provider_id in ('migration-out-test','migration-in-test')",
    );
    const unknownActor = (await migrations("", 24)).find(
      (v) => v.ws === withdrawal,
    );
    expect(unknownActor).toMatchObject({
      same_actor: null,
      withdrawal_receipt: true,
      deposit_receipt: true,
      classification: "Possible migration",
    });
  } finally {
    await rows(
      "delete from liquidity_events where provider_id in ('migration-out-test','migration-in-test')",
    );
    await rows("delete from rpc_token_deltas where signature=any($1::text[])", [
      [withdrawal, deposit],
    ]);
    await rows("delete from rpc_transactions where signature=any($1::text[])", [
      [withdrawal, deposit],
    ]);
  }
});
it("paginates the market directory without losing filters or repeating pools", async () => {
  const source = await first<{
    mint: string;
    quote: string;
    source_id: string;
    dex: string;
  }>("select mint,quote,source_id,dex from pools limit 1");
  expect(source).toBeDefined();
  const addresses = Array.from({ length: 105 }, (_, index) => key(index + 100));
  await rows(
    `insert into pools(address,dex,mint,quote,name,active,source_id)
     select address,$2,$3,$4,'Pagination test / SOL',false,$5
     from unnest($1::text[]) address on conflict(address) do nothing`,
    [addresses, source!.dex, source!.mint, source!.quote, source!.source_id],
  );
  const filter = { q: "Pagination test", dex: source!.dex };
  const firstPage = await marketPage(filter);
  const secondPage = await marketPage({ ...filter, page: "2" });
  expect(firstPage.items).toHaveLength(100);
  expect(firstPage.hasNext).toBe(true);
  expect(secondPage.items).toHaveLength(5);
  expect(secondPage.hasNext).toBe(false);
  expect(
    new Set([...firstPage.items, ...secondPage.items].map((p) => p.address))
      .size,
  ).toBe(105);
});
it("freezes, reproduces and publishes a complete multi-venue token lifecycle", async () => {
  const mint = key(240),
    quote = key(241),
    addresses = [key(242), key(243), key(244)];
  const source = (
    await first(
      "insert into source_records(provider,endpoint,digest) values('fixture','/lifecycle','lifecycle-edition') returning id",
    )
  ).id;
  await rows(
    "insert into protocols(id,name,directory_source,seen_at) values('lifecycle-a','Lifecycle A',$1,now()),('lifecycle-b','Lifecycle B',$1,now())",
    [source],
  );
  await rows(
    "insert into tokens(mint,symbol) values($1,'CASESTUDY'),($2,'QUOTE')",
    [mint, quote],
  );
  for (const [i, pool] of addresses.entries()) {
    await rows(
      "insert into pools(address,mint,quote,dex,name,created_at,source_id) values($1,$2,$3,$4,$5,now()-($6::int*interval '1 day'),$7)",
      [
        pool,
        mint,
        quote,
        i ? "lifecycle-b" : "lifecycle-a",
        "Lifecycle / quote",
        3 - i,
        source,
      ],
    );
    await rows(
      "insert into pool_snapshots(pool,bucket,captured_at,reserve,source_id) values($1,now()-interval '15 minutes',now()-interval '15 minutes',$2,$3)",
      [pool, String((i + 1) * 100), source],
    );
  }
  await rows(
    "insert into liquidity_events(pool,provider_id,signature,t,kind,usd,source_id) values($1,'event-add','lifecycle-signature',now()-interval '1 day','add',25,$2)",
    [addresses[0], source],
  );
  await rows(
    "insert into rpc_transactions(signature,status,accounts,programs) values('lifecycle-signature','found_success',$1,array[]::text[])",
    [[addresses[0]]],
  );
  expect((await tokenMarkets(mint)).events).toMatchObject([
    {
      kind: "add",
      signature: "lifecycle-signature",
      receipt: "found_success",
      source_id: source,
    },
  ]);
  const program = key(250);
  await rows(
    "insert into pool_programs(pool,program,slot,decoder_version) values($1,$2,123,'account-owner/1')",
    [addresses[0], program],
  );
  const vaults = JSON.stringify([
    { vault: key(251), mint, delta: "100", decimals: 6 },
    { vault: key(252), mint: quote, delta: "200", decimals: 6 },
  ]);
  await rows(
    "insert into decoded_liquidity(signature,pool,ordinal,program,instruction,kind,version,vaults,direction_matched) values('lifecycle-signature',$1,0,$2,'deposit','add','lp-instruction/1',$3,true),('lifecycle-signature',$1,1,$4,'deposit','add','lp-instruction/1',$3,true)",
    [addresses[0], program, vaults, key(253)],
  );
  expect(await poolOnchainInstructions(addresses[0])).toMatchObject([
    {
      instruction: "deposit",
      program,
      direction_matched: true,
      vaults: [{ delta: "100" }, { delta: "200" }],
    },
  ]);
  expect(await poolOnchainInstructions(addresses[1])).toEqual([]);
  expect((await poolCapabilities(addresses[0]))?.capabilities).toContainEqual([
    "Decoded onchain liquidity instruction",
    "Available",
  ]);
  expect((await poolCapabilities(addresses[1]))?.capabilities).toContainEqual([
    "Direct-event transaction association",
    "Unsupported",
  ]);
  const beforePublicLifecycle = await first<{ n: number }>(
    "select count(*)::int n from market_studies",
  );
  expect((await publicLifecyclePreview(mint)).result).toMatchObject({
    kind: "lifecycle",
    selected: 3,
    eventCount: 1,
    rpcMatched: 1,
  });
  expect(
    (await first<{ n: number }>("select count(*)::int n from market_studies"))
      ?.n,
  ).toBe(beforePublicLifecycle?.n);
  const id = await freezeMarkets("lifecycle", mint);
  const draft = await marketReport(id, true);
  expect(draft.result).toMatchObject({
    kind: "lifecycle",
    method: "token-lifecycle/1",
    mint,
    selected: 3,
    eligible: 3,
    protocols: 2,
    eventCount: 1,
    rpcMatched: 1,
    recentReserve: "600",
  });
  expect(draft.refs).toHaveLength(3);
  expect((await verifyMarketStudy(id)).digest).toBe(draft.result_digest);
  await migrate();
  expect((await verifyMarketStudy(id)).digest).toBe(draft.result_digest);
  await publishMarkets(id, draft.result_digest, true);
  expect((await marketReport(id)).published_at).toBeTruthy();
  expect(
    (await marketReports()).find((edition) => edition.id === id),
  ).toMatchObject({
    kind: "lifecycle",
    mint,
    symbol: "CASESTUDY",
  });
  expect(
    (await marketReports("casestudy")).map((edition) => edition.id),
  ).toContain(id);
  expect((await marketReports(mint)).map((edition) => edition.id)).toContain(
    id,
  );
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
    "Direct-event transaction association": "No matched receipt",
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

it("flags anomalous USD values independently of amounts, deduplicates event rows, and rejects contradictory pool metadata", async () => {
  const { saveMarkets } = await import("../../src/server/ingestion");
  const { poolSchema } = await import("../../src/domain/schemas");
  const { integritySample } = await import("../../src/server/integrity");
  const pool = key(212),
    mint = key(213),
    quote = key(214),
    t = iso(fixtureTime);
  const source = (
    await first(
      "insert into source_records(provider,endpoint,digest) values('fixture','/sample','test') returning id",
    )
  ).id;
  const row = poolSchema.parse({
    attributes: {
      address: pool,
      name: "Original / Q",
      pool_created_at: t,
      volume_usd: { h24: "100" },
      reserve_in_usd: "108294.82",
    },
    relationships: {
      base_token: { data: { id: "solana_" + mint } },
      quote_token: { data: { id: "solana_" + quote } },
      dex: { data: { id: "test-dex" } },
    },
  });
  await saveMarkets([{ p: row, source, at: iso(fixtureTime - 2800) }]);
  const conflict = structuredClone(row);
  conflict.relationships.base_token.data.id = key(215);
  conflict.attributes.name = "Other / Q";
  const second = (
    await first(
      "insert into source_records(provider,endpoint,digest) values('fixture','/sample','test-conflict') returning id",
    )
  ).id;
  await saveMarkets([
    { p: row, source, at: iso(fixtureTime - 2800) },
    { p: conflict, source: second, at: t },
  ]);
  expect(
    await first("select name,mint from pools where address=$1", [pool]),
  ).toMatchObject({ name: "Original / Q", mint });
  expect(
    (
      await first(
        "select count(*) n from pool_identity_conflicts where pool=$1",
        [pool],
      )
    ).n,
  ).toBe("1");
  expect(
    (
      await first("select count(*) n from pool_snapshots where source_id=$1", [
        second,
      ])
    ).n,
  ).toBe("0");
  await rows(
    "insert into candles(pool,mint,start_at,o,h,l,c,v,source_id) values($1,$2,$3,.000075,.000075,.000075,.000075,5,$4),($1,$2,$5,.513,.513,.513,.513,5,$4)",
    [pool, mint, iso(fixtureTime - 480), source, iso(fixtureTime - 60)],
  );
  const insert =
    "insert into liquidity_events(pool,provider_id,signature,t,kind,usd,base_mint,quote_mint,base_price,source_id) values($1,'case',$2,$3,'remove',442230970.30,$4,$5,0.51295,$6) on conflict do nothing";
  for (let i = 0; i < 2; i++)
    await rows(insert, [pool, key(230, 64), t, mint, quote, source]);
  const screened = (await integritySample({ pool })).summary[0];
  expect(screened).toMatchObject({
    observations: 1,
    flagged: 1,
    validated: 0,
    raw: "442230970.30",
    reconciled: null,
    screened: null,
  });
  const v = await first(
    "select flags,reference_price from event_valuations where pool=$1",
    [pool],
  );
  expect(v.flags).toEqual(
    expect.arrayContaining(["BASE_PRICE_DIVERGENCE", "RESERVE_CONTEXT"]),
  );
  expect(Number(v.reference_price)).toBe(0.000075);
});

it("retains quote-scoped source marks and excludes them from base-token analyses", async () => {
  const { saveMarkets } = await import("../../src/server/ingestion");
  const { poolSchema } = await import("../../src/domain/schemas");
  const pool = key(220),
    base = key(221),
    quote = key(222);
  const row = poolSchema.parse({
    attributes: {
      address: pool,
      name: "A / Q",
      volume_usd: { h24: "30" },
      reserve_in_usd: "25",
      fdv_usd: "400000",
      market_cap_usd: "170000000000",
      price_change_percentage: { h24: "10" },
    },
    relationships: {
      base_token: { data: { id: "solana_" + base } },
      quote_token: { data: { id: "solana_" + quote } },
      dex: { data: { id: "test-dex" } },
    },
  });
  for (const [i, mint] of [quote, base].entries()) {
    const source = await first(
      "insert into source_records(provider,endpoint,params,digest) values('fixture','/onchain/networks/solana/tokens/{mint}/pools',$1,'fixture') returning id",
      [{ resource: "/onchain/networks/solana/tokens/" + mint + "/pools" }],
    );
    await saveMarkets([
      { p: row, source: source.id, at: iso(fixtureTime + i * 300) },
    ]);
    expect(
      await first(
        "select market_cap,reserve from pool_snapshots where pool=$1 and source_id=$2",
        [pool, source.id],
      ),
    ).toMatchObject({ market_cap: "170000000000", reserve: "25" });
    expect(
      await first(
        "select market_cap,fdv,change_h24,reserve,base_fields_applicable from market_latest where address=$1",
        [pool],
      ),
    ).toMatchObject({
      market_cap: i ? "170000000000" : null,
      fdv: i ? "400000" : null,
      change_h24: i ? "10" : null,
      reserve: "25",
      base_fields_applicable: !!i,
    });
  }
});

it("reports separate missingness denominators and monitored freshness per protocol", async () => {
  const { protocolTable, historicalReserves } =
    await import("../../src/server/ecosystem");
  const p = key(230),
    mint = key(231),
    quote = key(232);
  const source = (
    await first(
      "insert into source_records(provider,endpoint,digest) values('fixture','/pools','coverage') returning id",
    )
  ).id;
  await rows(
    "insert into protocols(id,name,directory_source,seen_at) values('coverage-test','Coverage test',$1,now())",
    [source],
  );
  await rows("insert into tokens(mint) values($1),($2)", [mint, quote]);
  await rows(
    "insert into pools(address,mint,quote,dex,name,source_id,active) values($1,$2,$3,'coverage-test','Coverage',$4,true)",
    [p, mint, quote, source],
  );
  const baselineReserve = (await ecosystemSummary()).reserve;
  await rows(
    "insert into pool_snapshots(pool,bucket,captured_at,reserve,volume,transactions,source_id) values($1,now()-interval '2h',now()-interval '2h',999999999,null,null,$2)",
    [p, source],
  );
  const stale = (await protocolTable()).find((x) => x.id === "coverage-test");
  expect(stale).toMatchObject({
    active: 1,
    priced: 0,
    volume_priced: 0,
    activity_priced: 0,
    stale: 1,
    reserve: null,
    volume: null,
    buys: null,
    sells: null,
  });
  expect((await ecosystemSummary()).reserve).toBe(baselineReserve);
  await rows(
    "insert into pool_snapshots(pool,bucket,captured_at,reserve,volume,transactions,source_id) values($1,now()-interval '70 minutes',now()-interval '70 minutes',123,null,null,$2),($1,now(),now(),0,null,null,$2)",
    [p, source],
  );
  const current = (await protocolTable()).find((x) => x.id === "coverage-test");
  expect(current).toMatchObject({
    active: 1,
    priced: 1,
    stale: 0,
    reserve: "0",
    volume: null,
  });
  expect(await historicalReserves("coverage-test")).toMatchObject([
    { pairs: 1, before: "123", current: "0", delta: "-123" },
  ]);
});

it("paginates mint identities without repeating them", async () => {
  const mints = Array.from({ length: 105 }, (_, index) => key(index + 100));
  await rows(
    `insert into tokens(mint,symbol) select mint,'Pagination mint' from unnest($1::text[]) mint
     on conflict(mint) do update set symbol='Pagination mint'`,
    [mints],
  );
  await rows(`update pools set mint=address where address=any($1::text[])`, [
    mints,
  ]);
  const a = await tokenDirectory("Pagination mint");
  const b = await tokenDirectory("Pagination mint", "2");
  expect(a.items).toHaveLength(100);
  expect(a.hasNext).toBe(true);
  expect(b.items).toHaveLength(5);
  expect(b.hasNext).toBe(false);
  expect(new Set([...a.items, ...b.items].map((t) => t.mint)).size).toBe(105);
  expect((await tokenDirectory("Pagination mint", "999")).items).toHaveLength(
    0,
  );
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await db().end();
  await testDb.dispose();
});
