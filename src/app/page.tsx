import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock3,
  FileText,
  Layers3,
  MoveDownRight,
  ScanLine,
} from "lucide-react";
import { ProtocolTable } from "@/components/markets";
import { ecosystemSummary } from "@/server/ecosystem";
import { overview } from "@/server/read";
import {
  Attribution,
  Empty,
  Header,
  Panel,
  SourceFoot,
  Stat,
} from "@/components/ui";
import { FlowChart } from "@/components/flow";
import { Feed } from "@/components/feed";
import { money, stamp } from "@/domain/display";
export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const period = (await searchParams).period === "7d" ? "7d" : "24h";
  const [d, eco] = await Promise.all([overview(period), ecosystemSummary()]);
  const r = d.featured;
  return (
    <>
      <Header
        eyebrow="Solana market intelligence"
        title="Market Observatory"
        action={
          <div className="period" aria-label="Reporting period">
            {["24h", "7d"].map((p) => (
              <Link
                key={p}
                className={p === period ? "selected" : ""}
                href={"/?period=" + p}
              >
                {p === "24h" ? "24 hours" : "7 days"}
              </Link>
            ))}
          </div>
        }
      >
        The investigative intelligence layer for Solana. Explore monitored
        markets and trace liquidity shocks to their source.
      </Header>
      <div className="fresh-line">
        <span className="status-mark" />
        {d.health.freshness}
        <span className="divider" /> <Clock3 size={13} />
        {stamp(d.health.asOf)}
        <Link href="/methodology">
          Methodology <ArrowUpRight size={12} />
        </Link>
      </div>
      <div className="stats">
        <Stat
          label="Monitored pools"
          value={String(d.health.monitored)}
          hint={"of " + d.health.discovered + " discovered pools"}
          icon={<Layers3 />}
          href="/search?type=pools"
        />
        <Stat
          label="Qualifying events"
          value={d.health.asOf ? String(d.kpis.events) : "—"}
          hint={"Observed in the last " + period}
          icon={<Activity />}
          href={"/investigations?period=" + period}
        />
        <Stat
          label="Gross withdrawals"
          value={money(d.kpis.withdrawals, true)}
          hint="Qualifying removals · USD"
          tone="negative"
          icon={<MoveDownRight />}
          href={"/investigations?sort=magnitude&period=" + period}
        />
        <Stat
          label="Published reports"
          value={String(d.kpis.publications)}
          hint="Reviewed research revisions"
          icon={<FileText />}
          href="/reports"
        />
      </div>
      <div className="sample-strip">
        <Link href="/dex">{eco.protocols} monitored protocols</Link>
        <Link href="/tokens">{eco.tokens} unique mints</Link>
        <Link href="/markets">
          {money(eco.reserve, true)} observed reserves
        </Link>
        <Link href="/markets?anomaly=yes">Price anomalies ↗</Link>
      </div>
      <div className="overview-grid">
        <Panel
          kicker="Liquidity monitor"
          title="Observed liquidity flow"
          action={
            <Link className="chip" href="/flows">
              Direct events ↗
            </Link>
          }
        >
          {d.flow.length ? (
            <FlowChart data={d.flow} lo={d.from} hi={d.to} step={d.step} />
          ) : (
            <Empty title="Awaiting liquidity history">
              {d.health.configured
                ? "Collection has no observations in this window."
                : "Live data not configured."}
            </Empty>
          )}
          <SourceFoot>Gross flow · sampled pools · UTC</SourceFoot>
        </Panel>
        <section className="research-card">
          <div className="research-art" aria-hidden="true">
            <svg viewBox="0 0 420 140" preserveAspectRatio="xMidYMid slice">
              {Array.from({ length: 27 }, (_, i) => {
                const path = Array.from({ length: 101 }, (_, j) => {
                  const x = j * 4.3 - 4,
                    y =
                      43 +
                      i * 3 +
                      Math.sin(j * 0.065 + i * 0.05) * 8 -
                      Math.exp(-((j - 50 - i * 0.24) ** 2) / 162) *
                        (44 + Math.cos(i * 0.18) * 14) +
                      Math.sin(j * 0.155 + i * 0.06) * 9;
                  return (j ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
                }).join(" ");
                return (
                  <path
                    key={i}
                    d={path}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth=".9"
                  />
                );
              })}
            </svg>
          </div>
          <div className="research-card-text">
            <span className="eyebrow">
              <BookOpen size={13} />
              {r ? "Featured research" : "Research protocol"}
            </span>
            <h2>
              {r ? "Anatomy of a Liquidity Shock" : "Inside the event study"}
            </h2>
            <p>
              {r
                ? "How " +
                  r.n +
                  " observed tokens responded to qualifying liquidity withdrawals."
                : "How withdrawal events are aligned with SOL and matched peer pools."}
            </p>
            <Link
              className="text-action"
              href={r ? "/reports/" + r.slug : "/methodology"}
            >
              {r ? "Read the report" : "Explore the methodology"}{" "}
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </div>
      <Panel
        kicker="Event ledger"
        title="Recent investigations"
        action={
          <Link
            className="text-action"
            href={"/investigations?period=" + period}
          >
            View all <ArrowRight size={15} />
          </Link>
        }
      >
        <Feed items={d.feed} />
        <SourceFoot>
          <ScanLine size={13} /> Observed withdrawals · newest first
        </SourceFoot>
      </Panel>
      <ProtocolTable compact />
      <div className="footnote">
        Every market move has a story. Find the evidence. <Attribution />
      </div>
    </>
  );
}
