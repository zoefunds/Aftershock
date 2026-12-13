import { describe, expect, it } from "vitest";
import { minutePause } from "../../src/server/worker";

describe("scheduled collection pacing", () => {
  it("waits for a fresh minute when enough invocation time remains", () => {
    expect(minutePause(59_000, 170_000)).toBe(2_000);
    expect(minutePause(61_000, 170_000)).toBe(60_000);
  });

  it("stops before the invocation deadline", () => {
    expect(minutePause(59_000, 66_000)).toBeNull();
    expect(minutePause(169_000, 170_000)).toBeNull();
  });
});
