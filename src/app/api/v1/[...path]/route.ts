import { NextRequest } from "next/server";
import { handle } from "@/server/api";
export const dynamic = "force-dynamic";
async function route(
  r: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return handle(r, (await ctx.params).path);
}
export { route as GET, route as POST, route as PATCH };
