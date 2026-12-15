import "./env";
import { z } from "zod";
import { db } from "../src/server/db";
import {
  freezeMarkets,
  verifyMarketStudy,
  publishMarkets,
  marketReport,
} from "../src/server/market-study";
const [command, input, digest, confirmation] = process.argv.slice(2);
try {
  if (command === "draft") {
    const id = await freezeMarkets(
      z.enum(["activity", "fragmentation", "resilience", "brief"]).parse(input),
    );
    const r = await marketReport(id, true);
    console.log({
      id,
      title: r.result.title,
      sample: r.result.eligible,
      asOf: r.as_of,
      digest: r.result_digest,
    });
  } else if (command === "verify")
    console.log(await verifyMarketStudy(z.uuid().parse(input)));
  else if (command === "publish")
    console.log(
      await publishMarkets(
        z.uuid().parse(input),
        z
          .string()
          .regex(/^[a-f0-9]{64}$/)
          .parse(digest),
        confirmation === "--reviewed",
      ),
    );
  else throw new Error("Expected draft, verify or publish");
} finally {
  await db().end();
}
