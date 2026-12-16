import { afterAll, beforeAll, describe, it, expect, vi } from "vitest";
import { isolatedDatabase } from "../database";
import { seed } from "../seed";
import {
  db,
  first,
  rows,
  migrate,
  hash,
  take,
  transaction,
} from "../../src/server/db";
import { enqueue, lease, finish } from "../../src/server/queue";
import { queueHealth } from "../../src/server/workload";
import { ensureStorageHeadroom } from "../../src/server/storage";
import { cg, rpcEvidence } from "../../src/server/provider";
import { scheduleEventEvidence, workOne } from "../../src/server/worker";
import {
  publish,
  editDraft,
  draft,
  runStudy,
  reproduceStudy,
} from "../../src/server/study";
import { report, study, events, status } from "../../src/server/read";
import { protocolFlows } from "../../src/server/ecosystem";
import { login, passwordHash, session, logout } from "../../src/server/auth";
import {
  discover,
  iso,
  pollLiquidity,
  scheduleLiquidity,
} from "../../src/server/ingestion";
import { fixtureTime, key, syntheticFetch } from "../fixtures";
let isolated: Awaited<ReturnType<typeof isolatedDatabase>>,
  data: Awaited<ReturnType<typeof seed>>;
beforeAll(async () => {
  isolated = await isolatedDatabase();
  await migrate();
  await migrate();
  data = await seed();
}, 60000);
afterAll(async () => {
  await db().end();
  await isolated?.dispose();
});
describe("isolated PostgreSQL and synthetic upstream", () => {
  it("requests and stores a finalized version-1 transaction with a loaded pool address", async () => {
    const pool = key(1);
    const signature = key(201, 64);
    const fetchMock = vi.fn(async (_input: unknown, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      expect(body.method).toBe("getTransaction");
      expect(body.params[1]).toMatchObject({
        commitment: "finalized",
        maxSupportedTransactionVersion: 1,
      });
      return Response.json({
        result: {
          version: 1,
          slot: 123,
          blockTime: fixtureTime,
          transaction: {
            signatures: [signature],
            message: {
              accountKeys: [{ pubkey: key(99) }],
              instructions: [],
            },
          },
          meta: {
            err: null,
            loadedAddresses: { readonly: [pool], writable: [] },
            preTokenBalances: [
              {
                accountIndex: 0,
                mint: key(97),
                owner: key(98),
                uiTokenAmount: { amount: "9007199254740993", decimals: 6 },
              },
            ],
            postTokenBalances: [
              {
                accountIndex: 0,
                mint: key(97),
                owner: key(98),
                uiTokenAmount: { amount: "9007199254741043", decimals: 6 },
              },
            ],
          },
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    try {
      const result = await rpcEvidence(signature, pool);
      expect(result).toMatchObject({
        status: "found_success",
        association: "matched",
        slot: 123,
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(
        await first(
          "select account,mint,owner,delta_raw::text,decoder_version from rpc_token_deltas where signature=$1",
          [signature],
        ),
      ).toMatchObject({
        account: key(99),
        mint: key(97),
        owner: key(98),
        delta_raw: "50",
        decoder_version: "rpc-token-balance/1",
      });
      expect(
        await first(
          "select status,token_balance_count,token_balances_checked_at from rpc_transactions where signature=$1",
          [signature],
        ),
      ).toMatchObject({ status: "found_success", token_balance_count: 1 });
      vi.stubGlobal("fetch", async () =>
        Response.json({
          result: {
            version: 1,
            slot: 123,
            blockTime: fixtureTime,
            transaction: {
              signatures: [signature],
              message: { accountKeys: [{ pubkey: key(99) }], instructions: [] },
            },
            meta: { err: null },
          },
        }),
      );
      await rpcEvidence(signature, pool);
      expect(
        await first(
          "select count(*)::int n from rpc_token_deltas where signature=$1",
          [signature],
        ),
      ).toMatchObject({ n: 0 });
      expect(
        await first(
          "select token_balance_count from rpc_transactions where signature=$1",
          [signature],
        ),
      ).toMatchObject({ token_balance_count: 0 });
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("defers an RPC-limited receipt job without recording missing transaction evidence", async () => {
    const pool = key(1),
      signature = key(236, 64);
    const job = await enqueue(
      "verify_event",
      "rpc-limit-test",
      { pool, signature },
      0,
    );
    vi.stubGlobal(
      "fetch",
      async () =>
        new Response(null, {
          status: 429,
          headers: { "Retry-After": "3" },
        }),
    );
    try {
      const result = await workOne(["verify_event"]);
      expect(result).toMatchObject({
        status: "deferred",
        code: "RATE_LIMIT",
        retryAfterMs: 3000,
      });
      expect(
        await first(
          "select status,error_code,retry_base from jobs where id=$1",
          [job!.id],
        ),
      ).toMatchObject({
        status: "queued",
        error_code: "RATE_LIMIT",
        retry_base: 1,
      });
      expect(
        await first("select status from rpc_transactions where signature=$1", [
          signature,
        ]),
      ).toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
      await rows("delete from job_runs where job=$1", [job!.id]);
      await rows("delete from jobs where id=$1", [job!.id]);
    }
  });
  it("queues and verifies direct liquidity events outside the investigation sample", async () => {
    const pool = key(1);
    const signature = key(231, 64);
    const source = await first<{ id: string }>(
      "select id from source_records limit 1",
    );
    await rows(
      "insert into liquidity_events(pool,provider_id,signature,t,kind,usd,source_id) values($1,'standalone-add',$2,now(),'add',10,$3)",
      [pool, signature, source!.id],
    );
    vi.stubGlobal("fetch", async () =>
      Response.json({
        result: {
          slot: 321,
          blockTime: fixtureTime,
          transaction: {
            signatures: [signature],
            message: { accountKeys: [{ pubkey: pool }], instructions: [] },
          },
          meta: { err: null },
        },
      }),
    );
    try {
      expect(await scheduleEventEvidence(100)).toBeGreaterThan(0);
      let verified = false;
      for (let i = 0; i < 100; i++) {
        const job = await workOne(["verify_event"]);
        if (!job) break;
        if (
          (
            await first<{ status: string }>(
              "select status from rpc_transactions where signature=$1",
              [signature],
            )
          )?.status === "found_success"
        ) {
          verified = true;
          break;
        }
      }
      expect(verified).toBe(true);
      expect(
        await first(
          "select status,accounts from rpc_transactions where signature=$1",
          [signature],
        ),
      ).toMatchObject({ status: "found_success", accounts: [pool] });
      expect(
        await first(
          "select id from investigations where provider_id='standalone-add'",
        ),
      ).toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
      await rows(
        "delete from liquidity_events where pool=$1 and provider_id='standalone-add'",
        [pool],
      );
    }
  });
  it("prioritizes an investigated receipt and then schedules the next eligible event", async () => {
    const pool = key(1);
    const newest = key(233, 64);
    const older = key(234, 64);
    const source = await first<{ id: string }>(
      "select id from source_records limit 1",
    );
    await rows(
      `insert into liquidity_events(pool,provider_id,signature,t,kind,usd,source_id)
       values($1,'receipt-newest-test',$2,now(),'add',10,$4),
             ($1,'receipt-older-test',$3,now()-interval '1 second','add',10,$4)`,
      [pool, newest, older, source!.id],
    );
    await rows(
      "insert into investigations(event_key,pool,provider_id,t0,severity) values($1,$2,'receipt-older-test',now()-interval '1 second','small')",
      ["receipt-priority-test", pool],
    );
    try {
      expect(await scheduleEventEvidence(1)).toBe(1);
      expect(
        await first<{ signature: string }>(
          "select payload->>'signature' signature from jobs where kind='verify_event' and payload->>'signature'=any($1::text[])",
          [[newest, older]],
        ),
      ).toMatchObject({ signature: older });
      expect(await scheduleEventEvidence(1)).toBe(1);
      const scheduled = await rows<{ signature: string }>(
        "select payload->>'signature' signature from jobs where kind='verify_event' and payload->>'signature'=any($1::text[]) order by signature",
        [[newest, older]],
      );
      expect(scheduled.map((job) => job.signature)).toEqual(
        [newest, older].sort(),
      );
    } finally {
      await rows(
        "delete from investigations where event_key='receipt-priority-test'",
      );
      await rows(
        "delete from jobs where kind='verify_event' and payload->>'signature'=any($1::text[])",
        [[newest, older]],
      );
      await rows(
        "delete from liquidity_events where provider_id in ('receipt-newest-test','receipt-older-test')",
      );
    }
  });
  it("reserves receipt checks for old unchecked events while keeping investigated events current", async () => {
    const pool = key(1);
    const source = await first<{ id: string }>(
      "select id from source_records limit 1",
    );
    const ids = Array.from({ length: 8 }, (_, i) => `receipt-fairness-${i}`);
    const signatures = Array.from({ length: 8 }, (_, i) => key(240 + i, 64));
    try {
      for (let i = 0; i < 8; i++) {
        const old = i < 4;
        const when = old
          ? new Date(Date.UTC(2010, 0, i + 1)).toISOString()
          : new Date(Date.UTC(2100, 0, i - 3)).toISOString();
        await rows(
          "insert into liquidity_events(pool,provider_id,signature,t,kind,usd,source_id) values($1,$2,$3,$4,'add',10,$5)",
          [pool, ids[i], signatures[i], when, source!.id],
        );
        if (!old)
          await rows(
            "insert into investigations(event_key,pool,provider_id,t0,severity) values($1,$2,$3,$4,'small')",
            [ids[i], pool, ids[i], when],
          );
      }
      expect(await scheduleEventEvidence(8)).toBe(8);
      const scheduled = await rows<{ signature: string }>(
        "select payload->>'signature' signature from jobs where kind='verify_event' and payload->>'signature'=any($1::text[])",
        [signatures],
      );
      expect(scheduled.map((row) => row.signature).sort()).toEqual(
        signatures.sort(),
      );
    } finally {
      await rows(
        "delete from jobs where kind='verify_event' and payload->>'signature'=any($1::text[])",
        [signatures],
      );
      await rows("delete from investigations where event_key=any($1::text[])", [
        ids,
      ]);
      await rows(
        "delete from liquidity_events where provider_id=any($1::text[])",
        [ids],
      );
    }
  });
  it("schedules a finalized receipt once when token-account evidence has not been checked", async () => {
    const pool = key(1),
      sig = key(235, 64);
    const source = await first<{ id: string }>(
      "select id from source_records limit 1",
    );
    await rows(
      "insert into liquidity_events(pool,provider_id,signature,t,kind,usd,source_id) values($1,'balance-backfill-test',$2,now(),'add',10,$3)",
      [pool, sig, source!.id],
    );
    await rows(
      "insert into rpc_transactions(signature,status,accounts,programs) values($1,'found_success',$2,array[]::text[])",
      [sig, [pool]],
    );
    try {
      await scheduleEventEvidence(100);
      expect(
        await first(
          "select kind from jobs where kind='verify_event' and payload->>'signature'=$1",
          [sig],
        ),
      ).toMatchObject({ kind: "verify_event" });
    } finally {
      await rows(
        "delete from jobs where kind='verify_event' and payload->>'signature'=$1",
        [sig],
      );
      await rows(
        "delete from liquidity_events where provider_id='balance-backfill-test'",
      );
      await rows("delete from rpc_transactions where signature=$1", [sig]);
    }
  });
  it("reclaims only expired raw archives before enforcing storage headroom", async () => {
    const oldSource = await first(
      "insert into source_records(provider,endpoint,digest) values('coingecko','test:expired','expired') returning id",
    );
    const liveSource = await first(
      "insert into source_records(provider,endpoint,digest) values('coingecko','test:live','live') returning id",
    );
    await rows(
      `insert into market_response_archive(source,compressed,expires_at)
       values($1,$3,now()-interval '1 hour'),($2,$3,now()+interval '1 hour')`,
      [oldSource.id, liveSource.id, Buffer.from("original response")],
    );
    const result = await ensureStorageHeadroom(0);
    expect(result.expired).toBeGreaterThanOrEqual(1);
    expect(result.bytes).toBeGreaterThan(0);
    expect(
      await first(
        "select source from market_response_archive where source=$1",
        [oldSource.id],
      ),
    ).toBeUndefined();
    expect(
      await first(
        "select source from market_response_archive where source=$1",
        [liveSource.id],
      ),
    ).toBeDefined();
    expect(
      await first("select id from source_records where id=$1", [oldSource.id]),
    ).toBeDefined();
  });
  it("skips stale discovery cutoffs and obsolete reversed liquidity jobs", async () => {
    await rows(
      "insert into coverage_windows(scope,kind,lo,hi,status,source_ids) values($1,'liquidity',$2,$3,'complete','{}')",
      [key(1), iso(fixtureTime), iso(fixtureTime + 3000)],
    );
    const oldCutoff = iso(fixtureTime - 3600);
    expect(await scheduleLiquidity(key(1), oldCutoff)).toBeNull();
    const fetcher = vi.fn(() => {
      throw new Error("Unexpected provider request");
    });
    vi.stubGlobal("fetch", fetcher);
    try {
      expect(
        await pollLiquidity({
          pool: key(1),
          lo: String(fixtureTime + 3000),
          hi: String(fixtureTime - 3600),
        }),
      ).toEqual({ count: 0, page: 0, skipped: "obsolete_window" });
      expect(fetcher).not.toHaveBeenCalled();
      const oldJob = await enqueue("liquidity", "test:obsolete-window", {
        pool: key(1),
        lo: String(fixtureTime + 3000),
        hi: String(fixtureTime - 3600),
      });
      await rows(
        "update jobs set status='failed',error_code='JOB_FAILED' where id=$1",
        [oldJob.id],
      );
      expect((await queueHealth()).failures).toContainEqual(
        expect.objectContaining({
          kind: "liquidity",
          code: "JOB_FAILED · obsolete cutoff",
          count: 1,
        }),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("deduplicates inclusive pages, preserves distinct same-signature events and immutable membership", async () => {
    vi.stubGlobal("fetch", syntheticFetch);
    try {
      await discover(iso(fixtureTime + 3000));
      await pollLiquidity({
        pool: key(1),
        lo: String(fixtureTime - 7200),
        hi: String(fixtureTime + 3000),
      });
      expect(
        (await first("select count(*)::int n from liquidity_events")).n,
      ).toBe(3);
      expect(data.events).toHaveLength(2);
      expect(
        (await first("select count(*)::int n from cohort_members")).n,
      ).toBe(5);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("publishes only reviewed immutable revisions and isolates draft reads", async () => {
    const r = data.report;
    expect(await report(r.slug)).toBeUndefined();
    expect(await study(data.study)).toBeNull();
    await expect(publish(r.id, r.draft_digest, false)).rejects.toThrow(
      "REVIEW_REQUIRED",
    );
    await expect(publish(r.id, "wrong", true)).rejects.toThrow(
      "REVISION_CONFLICT",
    );
    const firstVersion = await publish(r.id, r.draft_digest, true);
    expect(firstVersion.version).toBe(1);
    expect((await report(r.slug)).digest).toBe(
      hash((await report(r.slug)).payload),
    );
    await expect(
      rows("update report_versions set digest='changed' where report=$1", [
        r.id,
      ]),
    ).rejects.toThrow("Frozen research record");
    await draft(data.study);
    const digest = await editDraft(
      r.id,
      r.draft_digest,
      "Reviewed correction for the synthetic test.",
    );
    expect((await publish(r.id, digest, true)).version).toBe(2);
    expect((await report(r.slug, 1)).digest).toBe(r.draft_digest);
    expect((await study(data.study))?.result.uniqueTokens).toBe(1);
  });
  it("freezes deterministic input and per-horizon denominators", async () => {
    const s = await first("select * from study_runs where id=$1", [data.study]);
    expect(hash(s.inputs)).toBe(s.digest);
    expect(await reproduceStudy(data.study)).toMatchObject({
      reproduced: true,
      events: 1,
      horizonRecords: 5,
    });
    expect(
      await runStudy(
        data.cohort,
        iso(fixtureTime + 3000),
        iso(fixtureTime - 7200),
      ),
    ).toBe(data.study);
    expect(s.result.summary[0].raw.n).toBe(1);
    expect(s.result.summary[4].raw.n).toBe(0);
  });
  it("leases once under contention, reclaims expiry and rejects stale completion", async () => {
    await enqueue("health", "test-lock");
    const [a, b] = await Promise.all([lease(["health"]), lease(["health"])]);
    const j = a ?? b;
    expect([a, b].filter(Boolean)).toHaveLength(1);
    await rows(
      "update jobs set lease_until=now()-interval '1 minute' where id=$1",
      [j!.id],
    );
    const next = await lease(["health"]);
    expect(next!.id).toBe(j!.id);
    await expect(finish(j!, null)).rejects.toThrow("LEASE_LOST");
    await finish(next!, null);
    expect(
      (await first("select status from jobs where id=$1", [j!.id])).status,
    ).toBe("done");
  });
  it("paginates without duplicates, validates bounds and rolls back quota reservations", async () => {
    const a = await events({ limit: "1" }),
      b = await events({ limit: "1", cursor: a.nextCursor! });
    expect(a.items[0].id).not.toBe(b.items[0].id);
    expect(a.items[0].valuation_status).toMatch(
      /^(Validated|Flagged|Missing|Provider-reported|Unavailable)$/,
    );
    await expect(events({ limit: "51" })).rejects.toThrow();
    await expect(events({ cursor: "!" })).rejects.toThrow();
    await take("test-quota", "minute", 1);
    await expect(
      transaction(async () => {
        await take("test-rollback", "minute", 1);
        await take("test-quota", "minute", 1);
      }),
    ).rejects.toThrow("RATE_LIMIT");
    expect(
      await first("select * from rate_limits where scope='test-rollback'"),
    ).toBeUndefined();
  });
  it("authenticates, revokes and stores only hashed sessions", async () => {
    const password = "synthetic-operator-test-only";
    process.env.ADMIN_PASSWORD_HASH = await passwordHash(password);
    await expect(login("wrong")).rejects.toThrow("UNAUTHENTICATED");
    const token = await login(password);
    expect(await session(token)).toBe(true);
    expect((await first("select id from admin_sessions")).id).not.toBe(token);
    await logout(token);
    expect(await session(token)).toBe(false);
  });
  it("handles permanent errors, retries transient failures, and rejects malformed provider JSON", async () => {
    try {
      for (const code of [400, 401, 403, 404]) {
        const f = vi.fn(async () => new Response(null, { status: code }));
        vi.stubGlobal("fetch", f);
        await expect(cg.ping()).rejects.toThrow("CG_HTTP_" + code);
        expect(f).toHaveBeenCalledTimes(1);
      }
      const f = vi
        .fn()
        .mockResolvedValueOnce(
          new Response(null, { status: 429, headers: { "Retry-After": "0" } }),
        )
        .mockResolvedValueOnce(new Response(null, { status: 500 }))
        .mockResolvedValueOnce(
          Response.json({ gecko_says: "ok", extra: "ignored" }),
        );
      vi.stubGlobal("fetch", f);
      expect((await cg.ping()).value.gecko_says).toBe("ok");
      expect(f).toHaveBeenCalledTimes(3);
      vi.stubGlobal("fetch", async () => Response.json({}));
      await expect(cg.ping()).rejects.toThrow("CG_SCHEMA");
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("compares direct events by protocol without including flagged USD in screened sums", async () => {
    const pool = await first<{
      address: string;
      dex: string;
      mint: string;
      quote: string;
      source_id: string;
    }>(
      `select p.address,p.dex,p.mint,p.quote,p.source_id from pools p
       join protocols d on d.id=p.dex and d.direct_events where p.active limit 1`,
    );
    expect(pool).toBeDefined();
    const before = (await protocolFlows(pool.dex, 24, "add"))[0];
    await rows(
      `insert into liquidity_events(pool,provider_id,signature,t,kind,usd,
       base_mint,quote_mint,base_amount,quote_amount,base_price,quote_price,source_id)
       values($1,'synthetic-flagged-flow',$2,now()-interval '1 minute','add',
       999999999,$3,$4,1,1,1,1,$5)`,
      [pool.address, key(201, 64), pool.mint, pool.quote, pool.source_id],
    );
    try {
      const after = (await protocolFlows(pool.dex, 24, "add"))[0];
      expect(after.adds).toBe((before?.adds ?? 0) + 1);
      expect(after.removes).toBe(0);
      expect(after.flagged).toBe((before?.flagged ?? 0) + 1);
      expect(after.added_usd).toBe(before?.added_usd ?? null);
      expect((await protocolFlows(pool.dex, 24, "remove"))[0]?.adds ?? 0).toBe(
        0,
      );
      expect(await protocolFlows("missing-venue", 24, "")).toEqual([]);
    } finally {
      await rows(
        "delete from liquidity_events where pool=$1 and provider_id='synthetic-flagged-flow'",
        [pool.address],
      );
    }
  });
  it("does not report a whole direct-event cohort fresh from one current pool", async () => {
    const eligible = await rows<{ address: string }>(
      `select p.address from pools p join protocols d on d.id=p.dex
       where p.active and d.direct_events order by p.address`,
    );
    expect(eligible.length).toBeGreaterThan(1);
    await rows(
      "delete from coverage_windows where kind='liquidity' and scope=any($1::text[])",
      [eligible.map((pool) => pool.address)],
    );
    const before = await status();
    expect(before.liquidityCoverage.eligible).toBe(eligible.length);
    expect(before.liquidityCoverage.recent).toBe(0);
    expect(before.freshness).toBe("awaiting collection");
    const lo = new Date(Date.now() - 120000).toISOString();
    const hi = new Date(Date.now() - 60000).toISOString();
    await rows(
      `insert into coverage_windows(scope,kind,lo,hi,status,source_ids)
       values($1,'liquidity',$2,$3,'complete','{}')`,
      [eligible[0].address, lo, hi],
    );
    const partial = await status();
    expect(partial.liquidityCoverage).toMatchObject({
      eligible: eligible.length,
      recent: 1,
    });
    expect(partial.freshness).toBe("partial liquidity coverage");
    for (const pool of eligible.slice(1))
      await rows(
        `insert into coverage_windows(scope,kind,lo,hi,status,source_ids)
         values($1,'liquidity',$2,$3,'complete','{}')`,
        [pool.address, lo, hi],
      );
    const complete = await status();
    expect(complete.liquidityCoverage.recent).toBe(eligible.length);
    expect(complete.freshness).toBe("periodically refreshed");
  });
  it("counts missing market evidence as missing while retaining the mint denominator", async () => {
    const before = (await status()).marketCoverage;
    const address = key(991);
    await rows(
      `insert into pools(address,dex,mint,quote,name,source_id,active)
       select $1,dex,mint,quote,'Unobserved pool',source_id,true
       from pools where active limit 1`,
      [address],
    );
    try {
      const after = (await status()).marketCoverage;
      expect(after.pools).toBe(before.pools + 1);
      expect(after.fresh_snapshots).toBe(before.fresh_snapshots);
      expect(after.priced_pools).toBe(before.priced_pools);
      expect(after.complete_trade_pools).toBe(before.complete_trade_pools);
      expect(after.mints).toBe(before.mints);
      expect(after.checked_mints).toBe(before.checked_mints);
    } finally {
      await rows("delete from pools where address=$1", [address]);
    }
  });
});
