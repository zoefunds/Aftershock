import {
  discover,
  pollLiquidity,
  storeCandles,
  iso,
} from "../src/server/ingestion";
import { rows } from "../src/server/db";
import { enrich } from "../src/server/investigation";
import { draft, runStudy } from "../src/server/study";
import { fixtureTime, key, syntheticFetch } from "./fixtures";
export async function seed() {
  const original = global.fetch;
  global.fetch = syntheticFetch;
  try {
    const at = iso(fixtureTime + 3000);
    const result = await discover(at);
    for (let i = 1; i <= 5; i++) {
      await pollLiquidity({
        pool: key(i),
        lo: String(fixtureTime - 7200),
        hi: String(fixtureTime + 3000),
      });
      await storeCandles(
        key(i),
        key(i + 10),
        fixtureTime - 4500,
        fixtureTime + 3000,
      );
    }
    const es = await rows("select id from investigations order by t0,id");
    for (const e of es) await enrich(e.id);
    const study = await runStudy(result.cohort, at, iso(fixtureTime - 7200));
    return {
      cohort: result.cohort,
      events: es.map((v) => v.id as string),
      study,
      report: await draft(study),
    };
  } finally {
    global.fetch = original;
  }
}
