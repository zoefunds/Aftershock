import "./env";
import { db, migrate } from "../src/server/db";
if (process.env.DATABASE_DIRECT_URL)
  process.env.DATABASE_URL = process.env.DATABASE_DIRECT_URL;
try {
  await migrate();
  console.log("Migrations current");
} finally {
  await db().end();
}
