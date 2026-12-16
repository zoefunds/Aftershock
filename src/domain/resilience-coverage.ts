import type { summarizeResilience } from "./resilience";

type Result = ReturnType<typeof summarizeResilience>;

/** Read-only presentation diagnostics; frozen method-1 results stay unchanged. */
export function resilienceCoverage(result: Result) {
  return result.groups.map((group) => {
    const events = result.observations.filter((e) => e.dex === group.dex);
    const positive = (value: string | null) =>
      value !== null && Number(value) > 0;
    const ready = (e: (typeof events)[number]) =>
      e.sol !== null &&
      e.age !== null &&
      e.preRisk !== null &&
      positive(e.reserve) &&
      positive(e.lwi);
    return {
      dex: group.dex,
      retained: events.length,
      outcome: events.filter((e) => e.sol !== null).length,
      reserve: events.filter((e) => positive(e.reserve)).length,
      intensity: events.filter((e) => positive(e.lwi)).length,
      prePath: events.filter((e) => e.preRisk !== null).length,
      allInputs: events.filter(ready).length,
    };
  });
}
