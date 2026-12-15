import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// Bounded public reads for immutable publications. No account or API key.
const origin =
  process.argv.slice(2).find((arg) => !arg.startsWith("--")) ||
  "https://after--shock.vercel.app";
const slug = "anatomy-of-a-liquidity-shock-cbd279457a";
async function get(path) {
  const response = await fetch(new URL(path, origin), {
    signal: AbortSignal.timeout(30000),
  });
  assert.equal(response.status, 200, "Public read failed for " + path);
  return response.json();
}
function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object")
    return (
      "{" +
      Object.keys(value)
        .sort()
        .map((k) => JSON.stringify(k) + ":" + canonical(value[k]))
        .join(",") +
      "}"
    );
  return JSON.stringify(value);
}
const { data: revision } = await get("/api/v1/reports/" + slug + "?version=1");
const { payload } = revision;
const digest = createHash("sha256").update(canonical(payload)).digest("hex");
assert.equal(digest, revision.digest);
assert.equal(
  digest,
  "5a8681ae79aaf90ea9c6d59d1b9c523b25d1054d10b9b8d5eac903ecdcbde6d4",
);
const [{ data: study }, { data: evidence }] = await Promise.all([
  get("/api/v1/studies/" + payload.studyId),
  get("/api/v1/events/" + payload.example.id + "/evidence"),
]);
assert.equal(study.digest, payload.studyInputDigest);
assert.equal(study.observations.length, study.result.uniqueTokens);
const h = study.result.summary.find((v) => v.horizon === 300);
const distribution = h.distribution.map(Number).sort((a, b) => a - b);
assert.ok(distribution.length > 0 && distribution.every(Number.isFinite));
assert.equal(distribution.length, h.peer.n);
const mid = Math.floor(distribution.length / 2);
const median =
  distribution.length % 2
    ? distribution[mid]
    : (distribution[mid - 1] + distribution[mid]) / 2;
assert.ok(Math.abs(median - Number(h.peer.median)) < 1e-10);
assert.equal(evidence.signature, payload.example.signature);
assert.equal(evidence.rpcStatus, "found_success");
assert.equal(evidence.poolAssociation, "matched");
console.log("Verified Report 001, revision 1 · SHA-256 " + digest);
console.log(
  study.observations.length +
    " tokens · " +
    h.peer.n +
    " matched five-minute outcomes · median " +
    median.toFixed(6) +
    " pp",
);
console.log(
  payload.example.name + " · finalized transaction, pool account matched",
);
console.log("https://explorer.solana.com/tx/" + evidence.signature);

if (process.argv.includes("--sensitivity")) {
  const id = "3d080f69-0c54-49bd-8f26-6f4d90a79226";
  const [{ data: edition }, { data: supplement }] = await Promise.all([
    get("/api/v1/market-studies/" + id),
    get("/api/v1/market-studies/" + id + "/sensitivity/1"),
  ]);
  assert.equal(edition.input_digest, supplement.inputDigest);
  assert.equal(
    createHash("sha256")
      .update(
        canonical({
          inputDigest: supplement.inputDigest,
          result: supplement.result,
        }),
      )
      .digest("hex"),
    supplement.digest,
  );
  assert.equal(
    supplement.digest,
    "24873b51a524ef2db2200022836181a5ffc3b73324c56c676c210c6de781702f",
  );
  const { raw, largest, withoutLargest } = supplement.result;
  // Reproduce the displayed five-decimal percentages from integer fixed-point USD.
  const [total, group, removed] = [raw.total, raw.group, largest.reserve];
  const precision = Math.max(
    ...[total, group, removed].map((x) => (x.split(".")[1] || "").length),
  );
  function units(value) {
    const [a, b = ""] = value.split(".");
    return BigInt(a + b.padEnd(precision, "0"));
  }
  function percent(a, b) {
    return Number((a * 10000000n + b / 2n) / b) / 100000;
  }
  assert.equal(
    percent(units(group), units(total)),
    Number(Number(raw.share).toFixed(5)),
  );
  const reduced = percent(
    units(group) - units(removed),
    units(total) - units(removed),
  );
  assert.equal(reduced, Number(Number(withoutLargest.share).toFixed(5)));
  assert.equal(withoutLargest.n, raw.n - 1);
  console.log(
    `Verified reserve sensitivity · ${raw.n} pools · ${percent(units(group), units(total))}% → ${reduced}% after removing ${largest.name}`,
  );
}

if (process.argv.includes("--brief")) {
  const id = "9ad6a85b-a4bf-4fc1-8e56-128834d9ab57";
  const { data: edition } = await get("/api/v1/market-studies/" + id);
  assert.equal(edition.kind, "brief");
  assert.ok(edition.published_at);
  const result = edition.result;
  assert.equal(result.method, "market-brief/2");
  assert.equal(
    createHash("sha256").update(canonical(result)).digest("hex"),
    edition.result_digest,
  );
  assert.equal(
    edition.result_digest,
    "79bcd70afde2c6869d2255c639abbd5c7ff6fab383189aea8de31241f7954709",
  );
  assert.equal(result.selected, 40);
  assert.equal(result.eligible, 40);
  assert.equal(result.protocols, 12);
  assert.equal(result.groups.length, result.protocols);
  assert.equal(
    result.groups.reduce((n, group) => n + group.pools, 0),
    result.eligible,
  );
  assert.equal(edition.refs.length, result.selected);
  assert.equal(new Set(edition.refs.map((r) => r.pool)).size, result.selected);
  assert.ok(
    edition.refs.every(
      (r) => r.source && r.captured && r.captured <= edition.as_of,
    ),
  );

  const { raw, largest, withoutLargest } = result.sensitivity;
  assert.equal(raw.n, result.eligible);
  assert.equal(withoutLargest.n, raw.n - 1);
  assert.equal(raw.total, result.totalReserve);
  assert.equal(
    raw.group,
    result.groups.find((g) => g.group === largest.dex).reserve,
  );
  const decimals = [raw.total, raw.group, largest.reserve]
    .map((s) => (s.split(".")[1] || "").length)
    .reduce((a, b) => Math.max(a, b), 0);
  const units = (s) => {
    const [whole, fraction = ""] = s.split(".");
    return BigInt(whole + fraction.padEnd(decimals, "0"));
  };
  assert.equal(
    units(raw.total) - units(largest.reserve),
    units(withoutLargest.total),
  );
  assert.equal(
    units(raw.group) - units(largest.reserve),
    units(withoutLargest.group),
  );
  const share = (group, total) =>
    Number((units(group) * 100000000n + units(total) / 2n) / units(total)) /
    1000000;
  assert.equal(
    share(raw.group, raw.total),
    Number(Number(raw.share).toFixed(6)),
  );
  assert.equal(
    share(withoutLargest.group, withoutLargest.total),
    Number(Number(withoutLargest.share).toFixed(6)),
  );

  assert.equal(result.quality.length, 9);
  assert.equal(new Set(result.quality.map((p) => p.pool)).size, 9);
  const sourcePools = new Set(edition.refs.map((r) => r.pool));
  for (const p of result.quality) {
    assert.ok(sourcePools.has(p.pool));
    assert.ok(p.source);
    assert.ok(p.flags.length);
    for (const flag of p.flags) {
      if (flag === "Reported reserve ≥ $100M")
        assert.ok(units(p.reserve) >= units("100000000"));
      else if (flag === "24h volume exceeds 100× reserves")
        assert.ok(
          units(p.reserve) > 0n && units(p.volume) > units(p.reserve) * 100n,
        );
      else assert.fail("Unknown quality flag: " + flag);
    }
  }
  console.log(
    `Verified public brief · ${result.eligible} pools, ${result.protocols} protocols, ${result.quality.length} quality flags · ${share(raw.group, raw.total)}% → ${share(withoutLargest.group, withoutLargest.total)}% largest-pool sensitivity`,
  );
}

if (process.argv.includes("--lifecycle")) {
  const id = "110edcf6-fc28-4952-8cd4-ca72e1390e7e";
  const { data: edition } = await get("/api/v1/market-studies/" + id);
  const result = edition.result;
  assert.equal(edition.kind, "lifecycle");
  assert.ok(edition.published_at);
  assert.equal(result.method, "token-lifecycle/1");
  assert.equal(result.mint, "BTMoS9bQfNitPpZQkBrLW4Njd4G3GW7ESZyA7cxnETCH");
  assert.equal(
    createHash("sha256").update(canonical(result)).digest("hex"),
    edition.result_digest,
  );
  assert.equal(
    edition.result_digest,
    "8c4569016644fcce7152f94af27a0a1eae1140660265c1a1b2683db101972475",
  );
  assert.equal(result.selected, result.poolEvidence.length);
  assert.equal(result.selected, edition.refs.length);
  const pools = new Set(result.poolEvidence.map((pool) => pool.pool));
  assert.equal(pools.size, result.selected);
  assert.deepEqual(pools, new Set(edition.refs.map((ref) => ref.pool)));
  assert.equal(
    new Set(result.poolEvidence.map((pool) => pool.dex)).size,
    result.protocols,
  );
  assert.equal(
    result.venues.reduce((n, venue) => n + venue.pools, 0),
    result.selected,
  );
  assert.equal(result.eventCount, result.eventTimeline.length);
  assert.equal(
    result.additions,
    result.eventTimeline.filter((event) => event.kind === "add").length,
  );
  assert.equal(
    result.removals,
    result.eventTimeline.filter((event) => event.kind === "remove").length,
  );
  assert.equal(
    result.rpcMatched,
    result.eventTimeline.filter((event) => event.rpcMatched).length,
  );
  const sources = new Set();
  for (const pool of result.poolEvidence) {
    assert.ok(pool.source);
    sources.add(pool.source);
    if (pool.snapshotSource) sources.add(pool.snapshotSource);
    if (pool.created) assert.ok(pool.created <= edition.as_of);
    if (pool.captured) assert.ok(pool.captured <= edition.as_of);
  }
  for (const event of result.eventTimeline) {
    assert.ok(pools.has(event.pool));
    assert.ok(event.t <= edition.as_of);
    assert.ok(event.signature && event.source);
    sources.add(event.source);
  }
  assert.equal(sources.size, result.sources);
  const recent = result.poolEvidence.filter(
    (pool) => pool.reserve !== null && pool.captured !== null,
  );
  assert.equal(recent.length, result.eligible);
  const decimals = Math.max(
    ...recent.map((pool) => (pool.reserve.split(".")[1] || "").length),
    (result.recentReserve.split(".")[1] || "").length,
  );
  const units = (value) => {
    const [whole, fraction = ""] = value.split(".");
    return BigInt(whole + fraction.padEnd(decimals, "0"));
  };
  const values = recent.map((pool) => units(pool.reserve));
  const total = values.reduce((sum, value) => sum + value, 0n);
  assert.equal(total, units(result.recentReserve));
  const hhi =
    Number(values.reduce((sum, value) => sum + value * value, 0n)) /
    Number(total * total);
  assert.ok(Math.abs(hhi - Number(result.reserveHhi)) < 1e-12);
  assert.equal(result.selected, 10);
  assert.equal(result.protocols, 4);
  assert.equal(result.eventCount, 37);
  assert.equal(result.rpcMatched, 0);
  console.log(
    `Verified public lifecycle · ${result.selected} pools, ${result.protocols} venue identifiers, ${result.eventCount} provider events, ${result.eligible} recent reserves · SHA-256 ${edition.result_digest}`,
  );
}

if (process.argv.includes("--lifecycle-cross")) {
  const id = "b97c1572-cd2e-4254-bbd8-29986031a2ac";
  const { data: edition } = await get("/api/v1/market-studies/" + id);
  const result = edition.result;
  assert.equal(edition.kind, "lifecycle");
  assert.ok(edition.published_at);
  assert.equal(result.method, "token-lifecycle/1");
  assert.equal(result.mint, "8hC8vETj3Di9JsiFXh3vzCpyUfRYTeL9cEA79UrdQ2oJ");
  assert.equal(
    createHash("sha256").update(canonical(result)).digest("hex"),
    edition.result_digest,
  );
  assert.equal(
    edition.result_digest,
    "e8c147fdc284dfa841eea6fc903fa92dedad7b59159bd6bf9f7b7b2adf170c3f",
  );
  assert.equal(result.selected, 3);
  assert.equal(result.protocols, 3);
  assert.deepEqual(
    new Set(result.poolEvidence.map((pool) => pool.dex)),
    new Set(["meteora-dbc", "meteora-damm-v2", "pumpswap"]),
  );
  const pools = new Set(result.poolEvidence.map((pool) => pool.pool));
  assert.equal(pools.size, 3);
  assert.equal(edition.refs.length, 3);
  assert.deepEqual(pools, new Set(edition.refs.map((ref) => ref.pool)));
  assert.equal(result.eventCount, 7);
  assert.equal(result.eventTimeline.length, 7);
  assert.equal(result.additions, 3);
  assert.equal(result.removals, 4);
  assert.equal(
    result.eventTimeline.filter((event) => event.kind === "add").length,
    3,
  );
  assert.equal(
    result.eventTimeline.filter((event) => event.kind === "remove").length,
    4,
  );
  assert.equal(result.rpcMatched, 7);
  assert.ok(
    result.eventTimeline.every(
      (event) =>
        pools.has(event.pool) &&
        event.rpcMatched &&
        event.source &&
        event.signature &&
        event.t <= edition.as_of,
    ),
  );
  assert.equal(
    new Set([
      ...result.poolEvidence.map((pool) => pool.source),
      ...result.eventTimeline.map((event) => event.source),
    ]).size,
    result.sources,
  );
  assert.equal(result.eligible, 0);
  assert.equal(result.recentReserve, null);
  assert.equal(result.reserveHhi, null);
  console.log(
    `Verified public cross-protocol lifecycle · ${result.selected} pools, ${result.protocols} venue identifiers, ${result.eventCount} provider events with stored matched receipts, no comparable recent reserves · SHA-256 ${edition.result_digest}`,
  );
}
