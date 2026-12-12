import "./env";
import { db } from "../src/server/db";
import { discover } from "../src/server/ingestion";
try {
  console.log(
    await discover(
      new Date(Math.floor(Date.now() / 3600000) * 3600000).toISOString(),
    ),
  );
} finally {
  await db().end();
}
