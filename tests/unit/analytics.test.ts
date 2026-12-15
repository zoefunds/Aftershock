import { describe, it, expect } from "vitest";
import {
  intensity,
  response,
  difference,
  ok,
  prices,
  replenishment,
  concentration,
  completeness,
  quantile,
  covered,
  match,
  type Candidate,
  type Bar,
} from "../../src/domain/analytics";
import { address, signature, candle, decimal } from "../../src/domain/schemas";
import { classifyTx } from "../../src/server/provider";
import { hash } from "../../src/server/db";
import { money } from "../../src/domain/display";
import bs58 from "bs58";
const key = (n: number, length = 32) =>
  bs58.encode(new Uint8Array(length).fill(n));
const t0 = 6000;
const bars: Bar[] = Array.from({ length: 12 }, (_, i) => ({
  t: t0 - 3600 + i * 300,
  o: "1",
  h: "1",
  l: "1",
  c: "1",
  v: "10",
  source: "s",
}));
describe("research method 1.0.0", () => {
  it("uses only strictly earlier, recent, positive reserve and flags inconsistent values", () => {
    const s = (t: number, reserve: string) => ({ t, reserve, source: "s" });
    expect(intensity("50", [s(t0 - 1, "200"), s(t0, "2")], t0).value).toBe(
      "25",
    );
    for (const v of [s(t0, "4"), s(t0 - 601, "100"), s(t0 - 1, "0")])
      expect(intensity("1", [v], t0).value).toBeNull();
    expect(intensity("501", [s(t0 - 1, "500")], t0).status).toBe("partial");
  });
  it("aligns completed bars, excludes empty bars and refuses future and stale observations", () => {
    const points = prices([
      ...bars,
      { ...bars[0], t: t0, c: ".6" },
      { ...bars[0], t: t0 + 300, c: "100", v: "0" },
    ]);
    const raw = response(points, t0, 300, t0 + 300);
    expect(raw.value).toBe("-40");
    expect(difference(raw, ok(-5, "percent")).value).toBe("-35");
    expect(response(points, t0, 1800, t0 + 300).status).toBe("pending");
    expect(response(points, t0, 3600, t0 + 3600).value).toBeNull();
    expect(response(points, t0, 30, t0 + 30).value).toBeNull();
  });
  it("rejects coarse benchmark observations", () => {
    expect(
      response(
        [
          { t: t0, p: "100", source: "a" },
          { t: t0 + 3600, p: "95", source: "b" },
        ],
        t0,
        3600,
        t0 + 3600,
        true,
      ).reason,
    ).toBe("BENCHMARK_RESOLUTION");
  });
  it("requires complete post-trigger liquidity windows and permits gross recovery above one", () => {
    const flows = [
      { t: t0, kind: "add" as const, usd: "500", source: "a" },
      { t: t0 + 100, kind: "add" as const, usd: "120", source: "b" },
    ];
    expect(replenishment("100", flows, t0, 300, true, t0 + 300).value).toBe(
      "1.2",
    );
    expect(replenishment("100", [], t0, 300, false, t0 + 300).value).toBeNull();
    expect(replenishment("100", [], t0, 300, true, t0 + 300).value).toBe("0");
  });
  it("combines adjacent coverage; a one-second gap remains incomplete", () => {
    const w = (lo: number, hi: number) => ({ lo, hi, status: "complete" });
    expect(covered([w(4, 10), w(0, 4)], 0, 10)).toBe(true);
    expect(covered([w(0, 4), w(5, 10)], 0, 10)).toBe(false);
  });
  it("calculates address-weighted HHI, anomaly exclusions, unknown volume and descriptive counts", () => {
    const ts = ["a", "b", "c", "d"].map((actor) => ({
      t: t0,
      usd: "100",
      actor,
      from: "sol",
      to: "mint",
      anomalous: false,
    }));
    const result = concentration(
      [...ts, { ...ts[0], usd: "800", anomalous: true }],
      "mint",
      true,
    );
    expect(result.hhi.value).toBe("0.25");
    expect(result.excluded).toBe(1);
    expect(result.interpretable).toBe(false);
    expect(result.buyUsd).toBe("400");
    expect(
      concentration([...ts, { ...ts[0], actor: null }], "mint", true).hhi
        .status,
    ).toBe("partial");
    expect(concentration([], "mint", true).hhi.value).toBeNull();
    expect(concentration([ts[0]], "mint", true).hhi.value).toBe("1");
  });
  it("counts pending checks and excludes nonapplicable checks", () => {
    const ec = completeness({
      rpc: "pass",
      price: "pending",
      liquidity: "not_applicable",
    });
    expect(ec.metric.value).toBe("50");
    expect(ec.applicable).toBe(2);
    expect(completeness({ x: "not_applicable" }).metric.value).toBeNull();
  });
  it("matches deterministically using pre-event features, distinct mints and eligible controls", () => {
    const treated: Candidate = {
      pool: "z",
      mint: "Z",
      quote: "q",
      dex: "d",
      created: 5,
      bars,
      reserve: [],
      baselineClear: true,
    };
    const peers = ["b", "c", "a"].map((p) => ({
      ...treated,
      pool: p,
      mint: p,
    }));
    const result = match(
      treated,
      [
        ...peers,
        { ...peers[0], mint: "Z" },
        { ...peers[0], pool: "0", baselineClear: false },
        { ...peers[0], pool: "1", created: t0 + 1 },
      ],
      t0,
    );
    expect(result.mode).toBe("reduced");
    expect(result.peers.map((p) => p.pool)).toEqual(["a", "b", "c"]);
    expect(match(treated, peers.slice(0, 2), t0).reason).toBe(
      "FEWER_THAN_THREE_CONTROLS",
    );
    expect(
      match(
        {
          ...treated,
          bars: [...bars, { ...bars[0], t: t0 + 100, c: "900", v: "120000" }],
        },
        peers,
        t0,
      ).peers,
    ).toEqual(result.peers);
  });
  it("interpolates order statistics and computes per-event percentage-point differences", () => {
    expect(quantile(["0", "-6", "-3"], 0.5)).toBe("-3");
    expect(difference(ok("-40", "percent"), ok("-3", "percent")).value).toBe(
      "-37",
    );
    expect(quantile(["10", "20"], 0.25)).toBe("12.5");
    expect(quantile([], 0.5)).toBeNull();
    expect(hash({ b: "2", a: ["1"] })).toBe(hash({ a: ["1"], b: "2" }));
  });
});

it("keeps tiny observed USD values distinct from zero and missing data", () => {
  expect(money("0.001684248865", true)).toBe("$0.00168425");
  expect(money("0.0000000001", true)).toBe("<$0.00000001");
  expect(money("0", true)).toBe("$0.00");
  expect(money(null, true)).toBe("—");
});
describe("provider evidence boundaries", () => {
  it("validates byte lengths, impossible prices and exact large amounts", () => {
    expect(address.parse(key(81))).toBe(key(81));
    expect(address.safeParse(key(81, 64)).success).toBe(false);
    expect(signature.safeParse(key(3)).success).toBe(false);
    expect(candle.safeParse([t0, 1, 2, 3, 1, 1]).success).toBe(false);
    for (const v of ["-1", "NaN", "Infinity", "oops"])
      expect(decimal.safeParse(v).success).toBe(false);
    expect(decimal.parse("900719925474099312345")).toBe(
      "900719925474099312345",
    );
  });
  it("distinguishes null, failed, mismatched and matched transactions", () => {
    const sig = key(7, 64),
      pool = key(2);
    const tx = {
      slot: 9,
      blockTime: t0,
      transaction: {
        signatures: [sig],
        message: { accountKeys: [{ pubkey: pool }], instructions: [] },
      },
      meta: { err: null },
    };
    expect(classifyTx(null, sig, pool).status).toBe("unavailable");
    expect(classifyTx(tx, sig, pool)).toMatchObject({
      status: "found_success",
      association: "matched",
      semantic: "not_checked",
    });
    expect(classifyTx(tx, key(9, 64), pool).status).toBe("mismatch");
    expect(
      classifyTx(
        { ...tx, meta: { err: { InstructionError: [0, "Custom"] } } },
        sig,
        pool,
      ).status,
    ).toBe("found_failed");
    expect(classifyTx(tx, sig, key(5)).association).toBe("not_established");
    expect(
      classifyTx(
        {
          ...tx,
          version: 1,
          transaction: {
            ...tx.transaction,
            message: { accountKeys: [{ pubkey: key(5) }], instructions: [] },
          },
          meta: {
            err: null,
            loadedAddresses: { readonly: [pool], writable: [] },
          },
        },
        sig,
        pool,
      ),
    ).toMatchObject({ status: "found_success", association: "matched" });
  });
});
