import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// Bounded public reads for the immutable first publication. No account or API key.
const origin = process.argv[2] || "https://after--shock.vercel.app";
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
