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
import { ecosystemSummary, venues } from "@/server/ecosystem";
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
export const metadata = { title: "Market Observatory" };
export default async function Observatory({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; dex?: string; mode?: string }>;
}) {
  const q = await searchParams,
    dex = (q.dex || "").slice(0, 100),
    period = q.period === "7d" ? "7d" : "24h",
    mode =
      q.mode === "reported" || q.mode === "validated" ? q.mode : "screened",
    dexQuery = dex ? "&dex=" + encodeURIComponent(dex) : "";
  const [d, eco, dexes] = await Promise.all([
    overview(period, dex, mode),
    ecosystemSummary(dex),
    venues(),
  ]);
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
                href={"/observatory?period=" + p + dexQuery + "&mode=" + mode}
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
      <form className="scope-select">
        <label>
          Protocol
          <select name="dex" defaultValue={dex}>
            <option value="">All Solana protocols</option>
            {dexes.map((d) => (
              <option value={d.id} key={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Event USD values
          <select name="mode" defaultValue={mode}>
            <option value="reported">All reported values</option>
            <option value="screened">Exclude flagged values</option>
            <option value="validated">Independently validated only</option>
          </select>
        </label>
        <input type="hidden" name="period" value={period} />
        <button className="button">Apply scope</button>
        <Link className="heading-link" href={"/markets?active=yes" + dexQuery}>
          Token and valuation filters ↗
        </Link>
      </form>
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
          value={String(eco.pools)}
          hint={"of " + eco.discovered + " discovered pools"}
          icon={<Layers3 />}
          href={"/markets?active=yes" + dexQuery}
        />
        <Stat
          label={
            mode === "screened"
              ? "Screened events"
              : mode === "validated"
                ? "Validated events"
                : "Observed events"
          }
          value={d.health.asOf ? String(d.kpis.events) : "—"}
          hint={"Observed in the last " + period}
          icon={<Activity />}
          href={"/investigations?period=" + period + dexQuery}
        />
        <Stat
          label={
            mode === "reported"
              ? "Reported withdrawals"
              : mode === "screened"
                ? "Screened withdrawals"
                : "Validated withdrawals"
          }
          value={money(d.kpis.withdrawals, true)}
          hint={
            mode === "reported"
              ? "Provider USD · includes flagged records"
              : mode === "screened"
                ? "Priced removals after flag exclusions"
                : "Requires an independent USD review"
          }
          tone="negative"
          icon={<MoveDownRight />}
          href={"/investigations?sort=magnitude&period=" + period + dexQuery}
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
        <Link href="/dex">
          <strong>{eco.protocols}</strong>
          <span>Monitored protocols</span>
        </Link>
        <Link href="/tokens">
          <strong>{eco.tokens}</strong>
          <span>Unique base mints</span>
        </Link>
        <Link className="sample-reserve" href="/markets">
          <strong>{money(eco.reserve, true)} reported reserves</strong>
          <span>
            {eco.priced} of {eco.pools} pools · within 1h of {stamp(eco.as_of)}
          </span>
        </Link>
        <Link href="/integrity">
          <strong>Valuation flags ↗</strong>
          <span>Inspect USD evidence</span>
        </Link>
        <Link href={"/markets?anomaly=yes" + dexQuery}>
          <strong>Price anomalies ↗</strong>
          <span>Browse screened markets</span>
        </Link>
      </div>
      <div className="overview-grid">
        <Panel
          kicker="Liquidity monitor"
          title="Observed liquidity flow"
          action={
            <Link className="chip" href={"/flows?period=" + period + dexQuery}>
              Direct events ↗
            </Link>
          }
        >
          {d.flow.length ? (
            <FlowChart data={d.flow} lo={d.from} hi={d.to} step={d.step} />
          ) : (
            <Empty title="No eligible liquidity history">
              {d.health.configured
                ? "No observations match this period, protocol and valuation policy."
                : "Live data not configured."}
            </Empty>
          )}
          <SourceFoot>
            Gross flow · sampled pools · UTC ·{" "}
            {mode === "screened"
              ? "flagged USD excluded"
              : mode === "validated"
                ? "independent USD reviews only"
                : "all provider-reported USD"}
          </SourceFoot>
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
            href={"/investigations?period=" + period + dexQuery}
          >
            View all <ArrowRight size={15} />
          </Link>
        }
      >
        <Feed items={d.feed} />
        <SourceFoot>
          <ScanLine size={13} /> Observed withdrawals · newest first · flagged
          valuations remain visible here for inspection
        </SourceFoot>
      </Panel>
      <ProtocolTable compact />
      <div className="footnote">
        Every market move has a story. Find the evidence. <Attribution />
      </div>
    </>
  );
}
