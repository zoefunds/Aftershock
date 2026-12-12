import Link from "next/link";
import { Attribution, Badge, Header, Stat } from "./ui";
import { StudyCharts } from "./study-charts";
import { CopyAction, PrintAction } from "./actions";
import { stamp, signed, money } from "@/domain/display";
import type { summarize } from "@/server/study";
export type Publication = {
  title: string;
  intro: string;
  asOf: string;
  studyId: string;
  studyInputDigest: string;
  methodologyVersion: string;
  params: { start: string; codeCommit: string };
  result: {
    uniqueTokens: number;
    monitored: number;
    discovered: number;
    qualifying: number;
    excluded: number;
    summary: ReturnType<typeof summarize>;
    limits: string[];
  };
  example: {
    id: string;
    name: string;
    usd: string;
    t0: string;
    signature: string;
    source: string;
    rpc: string;
    association: string;
  };
  selection: string;
};
export function PublicationView({
  p,
  slug,
  version,
  digest,
  publishedAt,
  latest,
  number,
}: {
  p: Publication;
  slug: string;
  version: number;
  digest: string;
  publishedAt?: string;
  latest: number;
  number?: number;
}) {
  const r = p.result,
    s = r.summary[0];
  const path = "/reports/" + slug + "/" + version;
  return (
    <article className="reader">
      <Link className="heading-link" href="/reports">
        ← Report archive
      </Link>
      <Header
        eyebrow={
          publishedAt
            ? "Research report No. " +
              String(number ?? version).padStart(3, "0")
            : "Private editorial preview"
        }
        title={p.title}
      >
        AFTERSHOCK Research ·{" "}
        {publishedAt ? stamp(publishedAt) : "Awaiting publication"}
      </Header>
      <div className="report-meta">
        <Badge tone="green">{publishedAt ? "Published" : "Draft"}</Badge>
        <Badge>Revision {version}</Badge>
        <Badge>Method {p.methodologyVersion}</Badge>
      </div>
      {version < latest && (
        <p className="notice">
          Historical revision.{" "}
          <Link className="data-link" href={"/reports/" + slug}>
            Read the latest revision
          </Link>
        </p>
      )}
      <section className="prose">
        <h2>Executive summary</h2>
        {p.intro && <p>{p.intro}</p>}
        <p>
          The study retained the earliest qualifying withdrawal for each of{" "}
          {r.uniqueTokens} distinct tokens. At five minutes, {s.peer.n} had at
          least three eligible control outcomes.
          {s.peer.median !== null
            ? " The median difference between the event pool and its matched controls was " +
              signed(s.peer.median, " percentage points") +
              "."
            : ""}
        </p>
      </section>
      <div className="stats">
        <Stat
          label="Discovered"
          value={String(r.discovered)}
          hint="Volume-ranked pools"
        />
        <Stat
          label="Monitored"
          value={String(r.monitored)}
          hint="Distinct base mints"
        />
        <Stat
          label="Events"
          value={String(r.qualifying)}
          hint="Qualifying withdrawals"
        />
        <Stat
          label="Retained"
          value={String(r.uniqueTokens)}
          hint={"Excluded repeats · " + r.excluded}
        />
      </div>
      <StudyCharts summary={r.summary} />
      <section className="prose">
        <h2>Follow the evidence</h2>
        <p>
          CoinGecko recorded a {money(p.example.usd)} removal in{" "}
          {p.example.name} at {stamp(p.example.t0)}. RPC status was{" "}
          {p.example.rpc.replaceAll("_", " ")}. Pool association was{" "}
          {p.example.association.replaceAll("_", " ")}.
        </p>
        <p>{p.selection}</p>
        <div className="inline-actions">
          <Link
            className="text-action"
            href={"/investigations/" + p.example.id}
          >
            Replay this event →
          </Link>
          <a
            className="text-action"
            href={"https://explorer.solana.com/tx/" + p.example.signature}
            target="_blank"
            rel="noreferrer"
          >
            Inspect on Solana Explorer ↗
          </a>
        </div>
      </section>
      <section className="prose">
        <h2>Sample and limitations</h2>
        <p>
          Study period {stamp(p.params.start)} through {stamp(p.asOf)}.
          Candidate controls share the DEX and quote mint and have covered
          pre-event liquidity history. The comparison uses median event-level
          differences.
        </p>
        <ul>
          {r.limits.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <Link href={"/research/" + p.studyId}>Inspect the frozen study</Link>
      </section>
      <section className="prose">
        <h2>Provenance and corrections</h2>
        <dl className="meta-list">
          <div>
            <dt>Data as of</dt>
            <dd>{stamp(p.asOf)}</dd>
          </div>
          <div>
            <dt>Study input SHA-256</dt>
            <dd className="code">{p.studyInputDigest}</dd>
          </div>
          <div>
            <dt>Revision SHA-256</dt>
            <dd className="code">{digest}</dd>
          </div>
          <div>
            <dt>Calculation commit</dt>
            <dd className="code">{p.params.codeCommit}</dd>
          </div>
          <div>
            <dt>Example source ID</dt>
            <dd className="code">{p.example.source}</dd>
          </div>
        </dl>
        <p>
          Corrections receive a new reviewed revision. Earlier permalinks retain
          their original evidence and calculations.
        </p>
        <Attribution />
        {publishedAt && (
          <div className="inline-actions no-print">
            <Link href={path}>Exact revision permalink</Link>
            <CopyAction
              value={
                new URL(path, process.env.APP_URL || "http://localhost:3000")
                  .href
              }
              label="Copy revision link"
            />
            <PrintAction />
          </div>
        )}
      </section>
    </article>
  );
}
