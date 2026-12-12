import { same } from "@/server/auth";
import { scheduledBatch } from "@/server/worker";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    secret.length < 32 ||
    !same(req.headers.get("authorization") || "", "Bearer " + secret)
  )
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  const processed = await scheduledBatch();
  return Response.json(
    { processed },
    { headers: { "Cache-Control": "no-store" } },
  );
}
