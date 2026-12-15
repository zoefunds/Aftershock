import Link from "next/link";
import { notFound } from "next/navigation";
import { marketReport } from "@/server/market-study";
import { idSchema } from "@/server/read";
import { MarketPublication } from "@/components/market-publication";
import { SaveAction } from "@/components/reading-list";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = idSchema.safeParse(id).success ? await marketReport(id) : null;
  return report
    ? {
        title: report.result.title,
        description:
          "Frozen, source-linked Solana market research powered by CoinGecko API.",
        alternates: { canonical: "/reports/market/" + id },
      }
    : { title: "Research report" };
}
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
      <div className="market-links">
        <SaveAction
          href={"/reports/market/" + id}
          title={s.result.title}
          kind="Market edition"
        />
      </div>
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
