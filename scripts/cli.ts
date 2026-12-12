import "./env";
import { writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { db, first, rows } from "../src/server/db";
import { cg, rpcEvidence, withinCallBudget } from "../src/server/provider";
import { directory, documentsEvents } from "../src/server/protocols";
import { discover, sec, storeCandles } from "../src/server/ingestion";
import { schedule, workOne } from "../src/server/worker";
import { runStudy, draft, publish, reproduceStudy } from "../src/server/study";
import { passwordHash } from "../src/server/auth";
const [command, ...args] = process.argv.slice(2);
const { values } = parseArgs({
  args,
  options: {
    id: { type: "string" },
    digest: { type: "string" },
    reviewed: { type: "boolean" },
    cohort: { type: "string" },
    asOf: { type: "string" },
    from: { type: "string" },
    name: { type: "string" },
  },
});
async function probe() {
  if (!process.env.COINGECKO_API_KEY) throw new Error("KEY_REQUIRED");
  const outputs: Record<string, unknown> = {};
  await cg.ping();
  outputs.auth = "accepted";
  const usage = await cg.usage();
  outputs.rpm = usage.value.rate_limit_request_per_minute;
  const dex = (await directory()).find((p) => documentsEvents(p.name))?.id;
  if (!dex) throw new Error("NO_DOCUMENTED_EVENT_DEX");
  outputs.dex = dex;
  const sample = (await cg.discover(dex, 1)).value.data;
  const p = sample[0];
  if (!p) throw new Error("NO_DISCOVERED_POOL");
  const pool = p.attributes.address,
    mint = p.relationships.base_token.data.id;
  let events = await cg.liquidity(pool);
  let evidencePool = pool;
  for (const candidate of sample.slice(1, 4)) {
    if (events.value.data.length) break;
    evidencePool = candidate.attributes.address;
    events = await cg.liquidity(evidencePool);
  }
  outputs.liquidityRecords = events.value.data.length;
  const event = events.value.data[0];
  if (!event) throw new Error("NO_PROBE_OBSERVATION");
  const now = Math.floor(Date.now() / 1000) - 5;
  const bars = (await cg.candles(pool, mint, now, 10)).value.data.attributes
    .ohlcv_list;
  outputs.candles = bars.length;
  // First try the observed pool. A quiet interval is a valid response. For a
  // nonempty schema check, query closed intervals with actual recorded volume.
  let trades = (await cg.trades(pool, now - 900, now)).value.data.length;
  for (const candidate of sample.slice(0, 4)) {
    if (trades) break;
    const addr = candidate.attributes.address;
    const observed =
      addr === pool
        ? bars
        : (
            await cg.candles(
              addr,
              candidate.relationships.base_token.data.id,
              now,
              10,
            )
          ).value.data.attributes.ohlcv_list;
    const last = observed
      .filter((b) => Number(b[5]) > 0 && b[0] + 300 <= now)
      .sort((a, b) => b[0] - a[0])[0];
    if (last) {
      trades = (await cg.trades(addr, last[0], last[0] + 299)).value.data
        .length;
      if (trades)
        outputs.tradeWindowStart = new Date(last[0] * 1000).toISOString();
    }
  }
  outputs.trades = trades;
  outputs.benchmark = (await cg.benchmark(now - 3600, now)).value.prices.length;
  const tx = await rpcEvidence(event.attributes.tx_hash, evidencePool);
  outputs.rpc = tx.status;
  outputs.poolAssociation = tx.association;
  console.log(JSON.stringify(outputs));
  if (
    tx.status !== "found_success" ||
    !outputs.candles ||
    !outputs.benchmark ||
    !outputs.trades
  )
    throw new Error("LIVE_COVERAGE_INCOMPLETE");
}
async function main() {
  switch (command) {
    case "probe":
    case "test:live":
      await withinCallBudget(29, probe);
      break;
    case "bootstrap": {
      const result = await discover(
        new Date(Math.floor(Date.now() / 3600000) * 3600000).toISOString(),
      );
      console.log(result);
      while (await workOne(["liquidity"])) {}
      const r = await first("select min(t0) lo from investigations");
      if (r?.lo) {
        const hi = Math.floor(Date.now() / 1000);
        for (const p of await rows(
          "select address,mint from pools where active order by address",
        ))
          for (
            let t = Math.max(hi - 604800, sec(r.lo) - 4200);
            t < hi;
            t += 295000
          )
            await storeCandles(p.address, p.mint, t, Math.min(hi, t + 295000));
      }
      console.log("Initial history prepared; worker continues enrichment.");
      break;
    }
    case "worker": {
      let stop = false;
      process.once("SIGINT", () => {
        stop = true;
      });
      process.once("SIGTERM", () => {
        stop = true;
      });
      let next = 0;
      while (!stop) {
        if (Date.now() >= next) {
          await schedule();
          next = Date.now() + 60000;
        }
        const r = await workOne();
        if (r) console.log(JSON.stringify(r));
        else await sleep(2000);
      }
      break;
    }
    case "tick":
    case "ingest":
      await schedule();
      console.log(await workOne());
      break;
    case "reproduce":
      if (!values.id) throw new Error("STUDY_ID_REQUIRED");
      console.log(await reproduceStudy(values.id));
      break;
    case "study": {
      const id = await runStudy(values.cohort, values.asOf, values.from);
      console.log({ study: id, draft: await draft(id) });
      break;
    }
    case "publish":
      if (!values.id || !values.digest || !values.reviewed)
        throw new Error("REVIEW_AND_DIGEST_REQUIRED");
      console.log(await publish(values.id, values.digest, true));
      break;
    case "admin:hash":
      {
        const chunks: Buffer[] = [];
        for await (const c of process.stdin) chunks.push(Buffer.from(c));
        console.log(
          await passwordHash(Buffer.concat(chunks).toString().trim()),
        );
      }
      break;
    case "db:generate": {
      const name = values.name;
      if (!name || !/^\d{3}_[a-z_]+$/.test(name))
        throw new Error("NUMBERED_MIGRATION_NAME_REQUIRED");
      await writeFile("db/migrations/" + name + ".sql", "-- " + name + "\n", {
        flag: "wx",
      });
      break;
    }
    default:
      throw new Error("UNKNOWN_COMMAND");
  }
}
try {
  await main();
} catch (e) {
  const msg = e instanceof Error ? e.message : "";
  console.error(/^[A-Z0-9_]+$/.test(msg) ? msg : "COMMAND_FAILED");
  process.exitCode = 1;
} finally {
  if (process.env.DATABASE_URL) await db().end();
}
