import Link from "next/link";
import { notFound } from "next/navigation";
import { detail, replay, idSchema } from "@/server/read";
import { crossReplay } from "@/server/cross-replay";
import { CrossPoolReplay } from "@/components/cross-replay";
import { ReplayDesk } from "@/components/replay";
import { CopyAction } from "@/components/actions";
import { Header, Stat } from "@/components/ui";
import { money, stamp, signed } from "@/domain/display";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ window?: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const w = (await searchParams).window ?? "6h";
  if (!["30m", "1h", "6h", "24h"].includes(w)) notFound();
  const [record, data] = await Promise.all([detail(id), replay(id, w)]);
  if (!record || !data) notFound();
  const e = record.event,
    lwi = record.metrics[0]?.lwi;
  const comparison = await crossReplay(e.pool, e.mint, e.t0, data.lo, data.hi);
  return (
    <>
      <Link className="heading-link" href="/investigations">
        ← Investigations
      </Link>
      <Header
        eyebrow="Liquidity withdrawal"
        title={e.name}
        action={<CopyAction />}
      >
        {stamp(e.t0)} · {e.dex} · {e.severity} observed magnitude
      </Header>
      <div className="stats">
        <Stat
          label="Observed withdrawal"
          value={money(e.usd, true)}
          hint="Combined token-leg value"
          tone="negative"
        />
        <Stat
          label="Withdrawal intensity"
          value={signed(lwi?.value)}
          hint={
            lwi?.reason
              ? "Historical baseline unavailable"
              : "Relative to pre-event reserve"
          }
        />
        <Stat
          label="Transaction"
          value={
            e.rpc_status === "found_success"
              ? "Found"
              : e.rpc_status.replaceAll("_", " ")
          }
          hint={"Pool association · " + e.association}
        />
        <Stat
          label="Market"
          value="Solana"
          hint="Open pool intelligence →"
          href={"/pools/" + e.pool}
        />
      </div>
      <ReplayDesk key={id + w} data={data} record={record} windowName={w} />
      <CrossPoolReplay data={comparison} />
      <section className="article-card">
        <h2>What the evidence shows</h2>
        <p>
          CoinGecko recorded a {money(e.usd)} withdrawal in {e.name} at{" "}
          {stamp(e.t0)}. The replay aligns the observation with closed USD price
          bars. Other market activity can also affect returns.
        </p>
        {record.related.length > 0 && (
          <div className="inline-actions">
            {record.related.map((r) => (
              <Link
                className="text-action"
                key={r.id}
                href={"/investigations/" + r.id}
              >
                Related event · {stamp(r.t0)} →
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
