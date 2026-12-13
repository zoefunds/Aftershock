import Link from "next/link";
import { notFound } from "next/navigation";
import { marketReport } from "@/server/market-study";
import { idSchema } from "@/server/read";
import { MarketPublication } from "@/components/market-publication";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const s = await marketReport(id);
  if (!s) notFound();
  return (
    <>
      <MarketPublication study={s} />
      {s.kind === "activity" && (
        <Link
          className="text-action"
          href={"/reports/market/" + id + "/sensitivity/1"}
        >
          Read the reserve sensitivity supplement →
        </Link>
      )}
    </>
  );
}
