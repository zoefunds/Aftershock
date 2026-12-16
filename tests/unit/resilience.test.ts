import { it, expect } from "vitest";
import {
  summarizeResilience,
  type ResilienceEvent,
} from "../../src/domain/resilience";
import { resilienceCoverage } from "../../src/domain/resilience-coverage";
const trigger = 1800000000;
function event(id: string, dex: string): ResilienceEvent {
  return {
    id,
    pool: id,
    mint: id,
    quote: "SOL",
    dex,
    name: id,
    t0: new Date(trigger * 1000).toISOString(),
    created: new Date((trigger - 86400) * 1000).toISOString(),
    source: "test",
    signature: "test",
    withdrawal: "10000",
    eventCount: 2,
    reserve: "100000",
    cap: null,
    snapshotSource: null,
    subsequentReserve: "95000",
    subsequentSource: null,
    sol: dex === "A" ? "8" : "3",
    peer: null,
    lwi: "10",
    lrr: "0",
    hhi: null,
    trades: 0,
    benchmarkSources: [],
    closes: Array.from({ length: 18 }, (_, i) => ({
      end: trigger + (i - 11) * 300,
      close: i === 12 ? "9" : "10",
      source: "test",
    })),
  };
}
it("respects the minimum, matches without replacement, and counts a recovery only after a decline", () => {
  const inputs = ["A", "B"].flatMap((d) =>
    Array.from({ length: 5 }, (_, i) => event(d + i, d)),
  );
  const r = summarizeResilience(inputs);
  expect(r.candidates).toBe(20);
  expect(r.comparisons[0]).toMatchObject({ n: 5, median: "5" });
  expect(new Set(r.comparisons[0].pairs.map((p) => p.first)).size).toBe(5);
  expect(r.groups[0].metrics.minutes).toEqual({ n: 5, median: "10" });
  expect(r.groups[0].metrics.lrr).toEqual({ n: 5, median: "0" });
  expect(resilienceCoverage(r)).toEqual([
    {
      dex: "A",
      retained: 5,
      outcome: 5,
      reserve: 5,
      intensity: 5,
      prePath: 5,
      allInputs: 5,
    },
    {
      dex: "B",
      retained: 5,
      outcome: 5,
      reserve: 5,
      intensity: 5,
      prePath: 5,
      allInputs: 5,
    },
  ]);
  expect(
    summarizeResilience([
      ...inputs.slice(0, 9),
      { ...inputs[9], reserve: "100" },
    ]).comparisons[0],
  ).toMatchObject({ n: 4, median: null });
});
it("preserves missing price windows, no decline, right censoring and incompatible quotes", () => {
  const a = event("a", "A"),
    b = event("b", "B");
  b.quote = "USDC";
  const hole = { ...a, id: "hole", closes: a.closes.slice(0, -1) };
  const censored = {
    ...a,
    id: "below",
    closes: a.closes.map((c) => (c.end > trigger ? { ...c, close: "9" } : c)),
  };
  const flat = { ...b, closes: b.closes.map((c) => ({ ...c, close: "10" })) };
  const r = summarizeResilience([hole, censored, flat]);
  expect(r.comparisons[0]).toMatchObject({ n: 0, median: null });
  expect(r.groups[0]).toMatchObject({ censored: 1, recovered: 0 });
  expect(r.groups[1].noDecline).toBe(1);
  expect(r.observations[0].volatility).toBeNull();
  expect(
    resilienceCoverage(
      summarizeResilience([{ ...a, reserve: null, lwi: null, closes: [] }]),
    ),
  ).toEqual([
    {
      dex: "A",
      retained: 1,
      outcome: 1,
      reserve: 0,
      intensity: 0,
      prePath: 0,
      allInputs: 0,
    },
  ]);
});
