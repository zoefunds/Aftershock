import { first } from "@/server/db";
export const dynamic = "force-dynamic";
export async function GET(
  _: Request,
  ctx: { params: Promise<{ state: string }> },
) {
  const { state } = await ctx.params;
  if (state === "live") return Response.json({ status: "alive" });
  if (state !== "ready")
    return Response.json({ status: "unknown" }, { status: 404 });
  let ready = false;
  try {
    const r = await first(
      "select exists(select 1 from schema_migrations where name='013_token_pool_checks.sql') and exists(select 1 from source_records where endpoint like '%liquidity_events') and exists(select 1 from provider_health where provider='coingecko' and status='ok') as ready",
    );
    ready = !!r.ready && !!process.env.COINGECKO_API_KEY;
  } catch {}
  return Response.json(
    { status: ready ? "ready" : "setup_or_provider_required" },
    { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
