import { Header, Panel, Attribution } from "@/components/ui";
export const metadata = { title: "Methodology" };
const methods = [
  [
    "Prospective market sample",
    "40 monitored pools · protocol breadth plus verified-event quota",
    "Each discovery round includes a first pool from every sampled DEX, up to eight volume-ranked pools from each verified direct-event venue, then fills remaining slots round-robin. The cohort records its exact order and limitations. This deliberate forensic oversampling does not estimate Solana-wide protocol shares; earlier frozen studies retain their original selection.",
  ],
  [
    "Withdrawal detection",
    "USD ≥ 5,000 or (USD ≥ 500 and reliable LWI ≥ 20%)",
    "Each removal uses the combined token-leg USD value reported by CoinGecko. A large event exceeds or equals $25,000 or 50% reliable intensity. Each pool and provider event ID contributes once.",
  ],
  [
    "Withdrawal intensity",
    "LWI (%) = 100 × removed USD / pre-event reserve USD",
    "Use the latest positive reserve snapshot strictly before the event and within ten minutes. Historical gaps remain unavailable. Values above 100% carry a consistency warning.",
  ],
  [
    "Market response",
    "Return (%) = 100 × (follow-up close / baseline close − 1)",
    "Use observed five-minute USD candles at their close time. Baseline and follow-up must be within ten minutes of the target, and follow-up must occur after the event. Empty bars and future closes are excluded.",
  ],
  [
    "Benchmark adjustment",
    "SOL-adjusted return (pp) = pool return − SOL/USD return",
    "Match SOL observations at or before the same targets. Insufficient resolution or elapsed coverage yields a missing outcome.",
  ],
  [
    "Matched controls",
    "Peer-adjusted return (pp) = pool return − median control return",
    "Use a distinct base mint, same DEX and quote, creation before the event and covered preceding hour without a qualifying shock. Require twelve contiguous preceding volume-bearing bars. Match 3–5 controls by log volume, age and volatility, plus reserve where available. Distance ≤ 2.5, age ratio after adding one day within ⅓–3, reserve ratio within 0.2–5. Ties resolve by pool address. Subsequent shocks are flagged separately.",
  ],
  [
    "Observed address concentration",
    "HHI = Σ (address USD volume / known-address USD volume)²",
    "Exclude flagged anomalous trades. Report coverage as partial for incomplete pagination, missing USD or more than 10% unknown-actor volume. At least 20 eligible trades are needed for interpretation. An address can represent many users.",
  ],
  [
    "Gross replenishment",
    "LRR = subsequent gross additions / trigger withdrawal",
    "Require complete liquidity coverage. Exclude same-second ambiguous additions. Gross additions can exceed the original withdrawal. Net flow is additions minus removals and can differ from reserve change.",
  ],
  [
    "Evidence coverage",
    "EC (%) = 100 × passed checks / applicable checks",
    "The checklist covers sources, prices, reserves, benchmark, trades, liquidity, transaction, pool association and peers. Pending checks count in the denominator. Completeness measures availability.",
  ],
  [
    "Study design",
    "One primary observation per mint across the sample",
    "Rank discovery by 24-hour volume and designate the first sampled pool per token. Retain the earliest qualifying withdrawal per mint. Compute event-level differences before medians. Quartiles use linear interpolation at (n−1)q. Varying denominators reflect missing outcomes. Retrospective discovery, selection and survivorship constrain inference.",
  ],
];
export default function Page() {
  return (
    <>
      <Header eyebrow="Research protocol · v1.0.0" title="Methodology">
        Definitions, eligibility rules and limitations behind each
        investigation.
      </Header>
      <div className="stack">
        {methods.map(([name, formula, text]) => (
          <Panel key={name} title={name}>
            <div className="content prose">
              <div className="formula mono">{formula}</div>
              <p>{text}</p>
            </div>
          </Panel>
        ))}
      </div>
      <div className="footnote">
        <a href="https://solana.com/developers/docs/rpc/http/gettransaction">
          Solana transaction reference ↗
        </a>
        <Attribution />
      </div>
    </>
  );
}
