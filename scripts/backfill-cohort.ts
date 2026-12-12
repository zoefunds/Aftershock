import "./env";
import { db, rows, first } from "../src/server/db";
import { storeCandles, sec } from "../src/server/ingestion";
try {
  const r = await first("select min(t0) lo,max(t0) hi from investigations");
  if (!r?.lo) throw new Error("NO_EVENTS");
  const hi = Math.floor(Date.now() / 1000),
    lo = sec(r.lo) - 4200;
  const pools = await rows(
    "select address,mint from pools where active order by address",
  );
  for (const p of pools) {
    for (let t = lo; t < hi; t += 295000)
      await storeCandles(p.address, p.mint, t, Math.min(hi, t + 295000));
  }
  console.log({
    pools: pools.length,
    from: new Date(lo * 1000).toISOString(),
    to: new Date(hi * 1000).toISOString(),
  });
} finally {
  await db().end();
}
