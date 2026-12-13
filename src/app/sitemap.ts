import type { MetadataRoute } from "next";
import { reports, studies } from "@/server/read";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_URL || "http://localhost:3000";
  const [r, s] = await Promise.all([reports("", 50), studies()]);
  return [
    "/",
    "/observatory",
    "/integrity",
    "/investigations",
    "/research",
    "/reports",
    "/methodology",
    "/status",
    ...s.map((x) => "/research/" + x.id),
    ...r.items.map((x) => "/reports/" + x.slug),
  ].map((path) => ({ url: base + path }));
}
