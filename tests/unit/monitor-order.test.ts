import { describe, expect, it } from "vitest";
import { monitorOrder } from "../../src/server/ingestion";

describe("prospective monitored-pool selection", () => {
  it("retains protocol breadth and reserves bounded direct-event history", () => {
    const venues = [
      ...Array.from({ length: 12 }, (_, i) => `other-${i}`),
      "pumpswap",
      "meteora-damm-v2",
    ];
    const groups = venues.map((dex) =>
      Array.from({ length: 20 }, (_, i) => ({ address: `${dex}-${i}`, dex })),
    );
    const selected = monitorOrder(
      groups,
      new Set(["pumpswap", "meteora-damm-v2"]),
      40,
    ).slice(0, 40);
    expect(new Set(selected).size).toBe(40);
    for (const dex of venues) expect(selected).toContain(`${dex}-0`);
    expect(
      selected.filter((address) => address.startsWith("pumpswap-")),
    ).toHaveLength(8);
    expect(
      selected.filter((address) => address.startsWith("meteora-damm-v2-")),
    ).toHaveLength(8);
  });

  it("does not duplicate a shared address or assume an unverified event endpoint", () => {
    const ordered = monitorOrder(
      [
        [
          { address: "shared", dex: "first" },
          { address: "first-2", dex: "first" },
        ],
        [
          { address: "shared", dex: "second" },
          { address: "second-2", dex: "second" },
        ],
      ],
      new Set(),
      2,
    );
    expect(ordered).toEqual(["shared", "first-2", "second-2"]);
  });
});
