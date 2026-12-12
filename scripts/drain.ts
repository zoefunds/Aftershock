import "./env";
import { db } from "../src/server/db";
import { workOne } from "../src/server/worker";
try {
  for (let i = 0; i < 80; i++) {
    const r = await workOne(["enrich"]);
    if (!r) break;
    console.log(r);
    if (r.code === "RATE_LIMIT") await new Promise((r) => setTimeout(r, 50000));
  }
} finally {
  await db().end();
}
