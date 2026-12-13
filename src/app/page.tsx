import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  Fingerprint,
  ScanLine,
} from "lucide-react";
import { LandingChart } from "@/components/landing-chart";
import type { Publication } from "@/components/publication";
import { fmt, signed, stamp } from "@/domain/display";
import { first } from "@/server/db";
import { ecosystemSummary } from "@/server/ecosystem";
import { bars } from "@/server/read";
import { marketReports } from "@/server/market-study";
import "./landing.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: { absolute: "AFTERSHOCK · Investigative intelligence for Solana" },
};

async function featured() {
  return first<{
    slug: string;
    version: number;
    payload: Publication;
    pool: string | null;
  }>(
    `select r.slug,v.version,v.payload,i.pool from reports r join report_versions v on v.report=r.id and v.version=r.latest
    left join investigations i on i.id::text=v.payload->'example'->>'id'
    where v.published_at is not null order by r.number limit 1`,
  );
}

export default async function Landing({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; dex?: string }>;
}) {
  const q = await searchParams;
  if (typeof q.period === "string" || typeof q.dex === "string") {
    const params = new URLSearchParams();
    if (typeof q.period === "string") params.set("period", q.period);
    if (typeof q.dex === "string") params.set("dex", q.dex);
    redirect("/observatory?" + params);
  }
  const [caseFile, scope, editions] = await Promise.allSettled([
    featured(),
    ecosystemSummary(),
    marketReports(),
  ]);
  const study = caseFile.status === "fulfilled" ? caseFile.value : null;
  const market = scope.status === "fulfilled" ? scope.value : null;
  const notes = editions.status === "fulfilled" ? editions.value : [];
  const example = study?.payload.example;
  const time = example ? Date.parse(example.t0) : 0;
  const candles =
    study?.pool && example
      ? await bars(
          study.pool,
          new Date(time - 3600000).toISOString(),
          new Date(time + 1800000).toISOString(),
        ).catch(() => [])
      : [];
  const reportPath = study
    ? "/reports/" + study.slug + "/" + study.version
    : "/reports";
  const result = study?.payload.result;
  const five = result?.summary.find((row) => row.horizon === 300);
  return (
    <div className="lp">
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-inner">
          <Link className="lp-brand" href="/" aria-label="AFTERSHOCK home">
            <svg width="38" height="32" viewBox="0 0 42 40" aria-hidden="true">
              <path
                d="M1 24h8l7-18 7 28 6-21 5 11h7"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.6"
                strokeLinejoin="bevel"
              />
            </svg>
            AFTERSHOCK
          </Link>
          <nav aria-label="Explore AFTERSHOCK">
            <a href="#workflow">How it works</a>
            <a href="#research">Research</a>
            <Link className="lp-nav-open" href="/observatory">
              Open dashboard <ArrowUpRight size={16} />
            </Link>
          </nav>
        </div>
      </header>
      <main id="main" className="lp-main">
        <section className="lp-wrap lp-hero">
          <div>
            <p className="lp-kicker">
              <span />
              Solana market intelligence
            </p>
            <h1>
              Every market move has a story.<em>Find the evidence.</em>
            </h1>
            <p className="lp-lede">
              Follow a Solana liquidity shock from CoinGecko’s market data to
              its onchain transaction. Check the token amounts, investigate
              unusual valuations and reproduce the published findings.
            </p>
            <div className="lp-actions">
              <Link className="lp-primary" href="/observatory">
                Open dashboard <ArrowRight size={18} />
              </Link>
              <Link
                className="lp-secondary"
                href={
                  example ? "/investigations/" + example.id : "/investigations"
                }
              >
                {example ? "Replay a real event" : "Browse investigations"}{" "}
                <ArrowUpRight size={17} />
              </Link>
              <Link className="lp-text" href={reportPath}>
                Read original research <ArrowRight size={16} />
              </Link>
            </div>
          </div>
          {example ? (
            <LandingChart example={example} candles={candles} />
          ) : (
            <div className="lp-case lp-fallback">
              <ScanLine size={32} />
              <h2>Investigate a liquidity event</h2>
              <p>
                The featured case file is currently unavailable. Explore the
                event archive and its evidence records.
              </p>
              <Link className="lp-text" href="/investigations">
                Open investigations <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </section>
        <section className="lp-band" aria-label="Monitored market coverage">
          <div className="lp-wrap lp-coverage">
            <div>
              <p className="lp-kicker">Coverage</p>
              <h2>Inside the monitored sample</h2>
              <p>
                {market?.as_of
                  ? "Last observation " + stamp(market.as_of)
                  : "Market observations currently unavailable"}
              </p>
            </div>
            <dl>
              {[
                [market?.pools, "Active pools"],
                [market?.protocols, "DEX protocols"],
                [market?.tokens, "Distinct token mints"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{market?.as_of ? fmt(value, 0) : "—"}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
        <section id="workflow" className="lp-wrap lp-section">
          <p className="lp-kicker">Investigation workflow</p>
          <h2>From market signal to source.</h2>
          <div className="lp-work-grid">
            {[
              {
                icon: ChartNoAxesCombined,
                title: "Find the market",
                copy: "Compare liquidity and trading activity across monitored DEXes. Follow a token mint into each pool where it trades.",
                path: "/markets",
                action: "Explore markets",
              },
              {
                icon: Activity,
                title: "Reconstruct the shock",
                copy: "Align price candles, trades and direct liquidity events on a shared timeline. Inspect the original Solana transaction where available.",
                path: "/event-replay",
                action: "Open event replay",
              },
              {
                icon: Fingerprint,
                title: "Check the finding",
                copy: "Compare outcomes against SOL and matched peers. Inspect sample sizes, excluded observations and frozen study inputs.",
                path: "/research",
                action: "Enter the research lab",
              },
            ].map(({ icon: Icon, ...item }) => (
              <article key={item.path}>
                <Icon size={27} strokeWidth={1.6} />
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
                <Link className="lp-text" href={item.path}>
                  {item.action} <ArrowRight size={16} />
                </Link>
              </article>
            ))}
          </div>
        </section>
        <section id="research" className="lp-research">
          <div className="lp-wrap lp-section">
            <p className="lp-kicker">Published research</p>
            <h2>Inside the evidence.</h2>
            {study && result ? (
              <article className="lp-report">
                <div>
                  <p className="lp-caption">
                    Featured event study · Revision {study.version}
                  </p>
                  <h3>
                    <Link href={reportPath}>{study.payload.title}</Link>
                  </h3>
                  <p>
                    The study followed {fmt(result.uniqueTokens)} tokens after
                    liquidity withdrawals.{" "}
                    {five
                      ? fmt(five.peer.n) +
                        " had enough matched peers for a five-minute comparison."
                      : ""}
                  </p>
                  <Link className="lp-text" href={reportPath}>
                    Read the full study <ArrowRight size={16} />
                  </Link>
                </div>
                {five?.peer.median != null && (
                  <div className="lp-finding">
                    <span>{signed(five.peer.median, " pp")}</span>
                    <p>Median five-minute return relative to matched pools</p>
                  </div>
                )}
              </article>
            ) : (
              <p className="lp-unavailable">
                A featured study is currently unavailable. Published editions
                can be opened from the research archive.
              </p>
            )}
            {notes.slice(0, 2).map((n) => (
              <Link
                key={n.id}
                className="lp-edition"
                href={"/reports/market/" + n.id}
              >
                <span>{n.title}</span>
                <ArrowUpRight size={20} />
              </Link>
            ))}
            <div className="lp-actions">
              <Link className="lp-secondary" href="/reports">
                Browse all reports <ArrowRight size={16} />
              </Link>
              <Link className="lp-text" href="/integrity">
                Inspect flagged valuations <ArrowUpRight size={16} />
              </Link>
              <Link className="lp-text" href="/methodology">
                Read the methodology <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="lp-wrap lp-footer">
        <span>AFTERSHOCK · Solana market intelligence</span>
        <div>
          <a href="https://www.coingecko.com/en/api">
            Powered by CoinGecko API ↗
          </a>
          <Link href="/status">System status</Link>
          <Link href="/privacy">Privacy</Link>
        </div>
      </footer>
    </div>
  );
}
