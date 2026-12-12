import { Header } from "@/components/ui";
import { MarketsTable } from "@/components/markets";
import { plain } from "@/server/read";
export const dynamic = "force-dynamic";
export const metadata = { title: "Solana markets" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <>
      <Header eyebrow="Market discovery" title="Solana markets">
        Inspect pool valuations, turnover and recorded price changes across the
        sampled protocols.
      </Header>
      <MarketsTable q={plain(await searchParams)} />
    </>
  );
}
