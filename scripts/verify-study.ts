import "./env";
import Decimal from "decimal.js";
import { db, first, rows, hash } from "../src/server/db";
import { cg, rpcEvidence } from "../src/server/provider";
import { sec } from "../src/server/ingestion";
import type { Observation } from "../src/server/study";
try {
  const s = await first(
    "select * from study_runs order by created_at desc limit 1",
  );
  if (!s || hash(s.inputs) !== s.digest) throw new Error("STUDY_DIGEST");
  Decimal.set({ precision: 60 });
  const obs = s.inputs.observations as Observation[];
  for (const o of obs.slice(0, 3)) {
    const stored = await first(
      "select l.* from investigations i join liquidity_events l using(pool,provider_id) where i.id=$1",
      [o.id],
    );
    const observed = (await cg.liquidity(o.pool)).value.data.find(
      (l) => l.id === stored.provider_id,
    );
    if (
      !observed ||
      observed.attributes.kind !== "remove" ||
      observed.attributes.tx_hash !== stored.signature ||
      observed.attributes.volume_in_usd !== stored.usd ||
      sec(observed.attributes.block_timestamp) !== sec(o.t0)
    )
      throw new Error("SOURCE_MISMATCH");
    const tx = await rpcEvidence(o.signature, o.pool);
    console.log({
      event: o.id,
      sourceMatch: true,
      rpc: tx.status,
      association: tx.association,
    });
  }
  const o = obs.find((v) => v.metrics.some((m) => m.peer.value !== null))!,
    m = o.metrics.find((m) => m.peer.value !== null)!;
  const prices = await rows(
    "select c,start_at from candles where pool=$1 and start_at + interval '5 minutes' between $2::timestamptz-interval '10 minutes' and $3::timestamptz order by start_at",
    [o.pool, o.t0, new Date((sec(o.t0) + m.horizon) * 1000)],
  );
  const before = prices
      .filter((b) => sec(b.start_at) + 300 <= sec(o.t0))
      .at(-1),
    after = prices.at(-1);
  const raw = new Decimal(after!.c).div(before!.c).minus(1).times(100);
  if (
    raw
      .minus(m.raw.value!)
      .abs()
      .gt(new Decimal(m.raw.value!).abs().plus(1).mul("1e-36"))
  )
    throw new Error("RETURN_MISMATCH");
  const vals = obs
    .flatMap((o) =>
      o.metrics
        .filter((m) => m.horizon === 300 && m.peer.value !== null)
        .map((m) => new Decimal(m.peer.value!)),
    )
    .sort((a, b) => a.cmp(b));
  const middle = Math.floor(vals.length / 2),
    median =
      vals.length % 2
        ? vals[middle]
        : vals[middle].plus(vals[middle - 1]).div(2);
  if (median.minus(s.result.summary[0].peer.median).abs().gt("1e-35"))
    throw new Error("MEDIAN_MISMATCH");
  console.log({
    event: o.id,
    baseline: before!.c,
    followup: after!.c,
    horizon: m.horizon,
    rawPct: raw.toFixed(6),
    matched5m: vals.length,
    medianPp: median.toFixed(6),
    digest: "verified",
  });
} finally {
  await db().end();
}
