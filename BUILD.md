# AFTERSHOCK — Master Build Specification

**Version:** 2.0 | **Date:** 12 December 2026 | **Target:** Long Tail Hackathon — Analytics, Data & Media  
**Product:** AFTERSHOCK — Solana Market Intelligence  
**Tagline:** Every market move has a story. Find the evidence.  
**Status:** Implementation specification, not a claim that the product already exists.

> **Instruction to the coding agent:** Treat this entire file as the project specification and definition of done. Build the application end to end, not a scaffold, design mockup, or a generic crypto dashboard. Work autonomously through the implementation phases, use real CoinGecko and Solana data, run tests, document decisions and blockers, and deliver a reproducible, deployable application. Never manufacture a successful integration, deployment, research result, or onchain verification. Do not stop at planning. Where a dependency is unavailable, implement and test the real integration boundary, expose the limitation clearly, and complete all independent work. Ask the owner only for essential credentials or actions that cannot be performed without authorization.

---

## Mandatory multi-DEX amendment · 12 December 2026

**AFTERSHOCK — The investigative intelligence layer for Solana.** This section supersedes narrower protocol assumptions throughout the original design. The first frozen publication retains its historical universe.

1. **Market intelligence (default).** Discover the Solana DEX directory dynamically. Sample pools across available protocols, preserving Raydium AMM, CPMM and CLMM, Meteora DAMM v1, v2 and DLMM, Orca Whirlpool, PumpSwap and other markets where evidenced. Provider DEX labels can group programs. Identify a specific implementation only with supporting evidence. Follow base and quote mint relationships across multiple pools. Capture historical price/volume, reserve, buys/sells, valuation, trades, age, holder context, anomalies and benchmark comparisons with explicit coverage.
2. **Deep forensics.** Verify the dedicated liquidity endpoint on each officially documented integration, initially PumpSwap and Meteora DAMM v2. Preserve provider event identity, token legs, wallets, signatures, times and source. Reconstruct shocks, replenishment, event replay and studies across compatible records.
3. **Extended forensics.** Add independently testable adapters, canonical normalized records and versioned program/decoder references. Use official protocol documents, IDLs and confirmed transaction structures for semantic decoding. Ordinary transfers cannot establish a withdrawal. Retain source responses privately within retention and rights limits.
4. **Persistence and reliability.** Track DEX and program registries, capabilities and provenance at protocol and pool granularity, multiple pool relationships, historical aggregates, candidate migrations, lifecycle and cross-pool evidence. Add migrations safely, preserve immutable old study inputs, and isolate failures with per-protocol checkpoints and bounded retries.
5. **Observatory and cross-DEX intelligence.** Display monitored pools, mints, reserve USD, protocol trading activity, anomalies, event evidence and freshness. Support filters by protocol, mint, pool, age, market cap, reserves, event type, magnitude, verification and time. Aggregate each unique pool once. Distinguish changes in marked USD reserve from observed liquidity instructions.
6. **Migration, lifecycle and propagation.** For same-mint movements consider direction, token quantities, timing, wallet, signature, verified transfers, creation and graduation. Classify insufficient, possible, strong, or verified, reserving verified for a traced transaction trail. Present relationship graphs, chronological evidence, lifecycle milestones and flow comparison without causal inference.
7. **Replay and resilience.** Synchronize selectable pools and DEXes on UTC, preserve gaps, align price, reserve, trades and actual events. Compare benchmark-adjusted responses, intensity, replenishment, volatility, concentration and recovery only with eligible, comparable pre-event matches and explicit denominators.
8. **Research Studio.** Support scoped shock, migration, resilience, lifecycle, fragmentation, long-tail, comparative DEX activity and propagation research when inputs support the question. Reviewed permanent reports include frozen inputs, methodology, sample size, graphics, attribution, evidence links and limitations. At least one substantive genuine publication is mandatory.
9. **Navigation and disclosure.** Observatory, Markets, DEX Intelligence, Investigations, Event Replay, Liquidity Flows, Token Intelligence, Research Lab, Research Studio, Published Reports and Methodology. Render functional controls with loading, missing, stale and failure states. Capability vocabulary covers available, partial, unavailable, unsupported, awaiting ingestion and temporarily degraded. Unknown numeric values remain null.
10. **Release order.** P0 includes dynamic discovery and normalization, capability registry, multi-DEX Observatory, token/pool relationships, supported deep forensics, replay, RPC, cross-DEX comparison, research publication and deployment. P1 includes flows, migration, multi-pool replay, lifecycle, resilience and verified adapters. P2 includes propagation, extended graphs, automation, more decoders and optional onchain registration. Additional release checks cover real provider results, deduplication, same-mint relationships, aggregation, historical alignment, evidence classification, protocol failures, registry migrations and browser interactions. Release claims require actual tests and deployed behavior.

## 0. Agent operating contract

1. Inspect the existing repository, package manager, git status and any local agent instructions first. Preserve unrelated user work. If the repository is empty, initialize the architecture below. Never destroy existing files or rewrite shared history without authorization.
2. Read the official track, API and Solana documentation in Section 27. Use the CoinGecko docs index and official coding skill if available. Verify actual endpoint access and response schemas with the owner's Analyst key before depending on a field. Do not treat an example response in documentation as collected market data.
3. Create `docs/IMPLEMENTATION_STATUS.md` with a checklist of all P0/P1/P2 requirements, actual progress, tests and decisions. Update it at the end of each phase. Create `docs/API_CAPABILITIES.md` with dated, redacted probe results, supported DEX IDs, observed schema, rate/credit limits and unsupported features.
4. Use small, coherent commits where git write access exists. Pin dependency versions and commit the lockfile. Prefer straightforward, maintainable code over speculative infrastructure. If a named package is incompatible, choose a maintained equivalent, record the change and preserve the required behavior.
5. Never expose secrets in browser bundles, URLs, logs, screenshots, fixtures, commits, or demos. Do not deploy paid infrastructure or make a transaction using the owner's wallet without explicit authorization. Do not invent credentials, a live URL, screenshots, video, or repository publication.
6. Implement P0 before P1 and P2. P0 is the mandatory, fully functioning submission. P1 completes the broader product. P2 is optional. Do not ship fake buttons, dead links, hidden placeholders, or mocked values on any production route. Hide unfinished optional modules behind a disabled-by-default feature flag or remove their navigation.
7. Run the acceptance gates in Section 25. Fix failures. At handoff list what was actually run and what remains unverified. A passing unit suite is not proof of live integration.
8. Use the official deadline from the listing/builder kit after verification. As of this specification the planned submission cutoff is 15 Dec 2026, 23:59 UTC (16 Dec, 00:59 WAT); verify before submission. Prioritize a polished, honest P0 rather than an unfinished feature-rich build.

## 1. Product mission and competition strategy

AFTERSHOCK is an investigative market research platform for Solana's long-tail liquidity pools. It detects significant market events, reconstructs what is observable before/during/after an event, compares the response with contemporaneous peer markets, verifies transaction references via Solana RPC, and turns findings into public, versioned research stories.

The primary users are crypto journalists, independent analysts, and ecosystem researchers. The secondary users are launchpad and protocol teams. They should be able to answer:

- What changed in this pool, and when?
- Was the movement associated with a liquidity removal, unusual trading activity, broad SOL weakness, or a possible pool migration?
- What can we verify from the original sources, and what is only a hypothesis?
- How unusual was the market response relative to similar pools?
- Can I share a transparent, reproducible report without assembling all the data manually?

**Positioning:** NOT a swap terminal, risk-rating service, trading signal product, token screener clone, prediction market, or AI chat wrapper. Do not add order execution, payments, speculative token recommendations, or a proprietary token. The user does not need a wallet to read or investigate public market data.

**Hackathon strategy:** Judges should see a live event replay, a real transaction evidence trail, a matched comparison, and a genuine published research report in under three minutes. Make the data and methodology—not animations or AI prose—the source of differentiation. Competitor research is incomplete; originality and a prize are not guaranteed. Do not make unsupported claims about the other submissions.

### 1.1 Judging alignment

| Judging concern | Product proof |
|---|---|
| Real usefulness | A researcher can go from finding an event to a shareable evidence-backed story without leaving the app. |
| CoinGecko usage | Discovery, pool data, liquidity events, OHLCV, trades and benchmark prices are core inputs. |
| Execution | End-to-end real ingestion, computation, persistent storage, deployed UI, reproducible setup. |
| Solana | Mainnet transaction retrieval and inspectable evidence with accurate verification status. |
| Design/demo | Fast, accessible, coherent investigative workflow; meaningful chart interactions. |
| Track-specific insight | Actual comparative study, transparent formulas, coverage and limitations, shareable output. |

## 2. Scope and priorities

| Priority | Deliverables |
|---|---|
| P0 | Observatory; pool discovery/search; dynamic multi-DEX Solana universe; liquidity-event ingestion; historical price/trade windows; event detail and interactive replay; SOL-adjusted and peer comparison when supported; Solana transaction evidence; reproducible research study/report generator; at least one real public sample report; methodology; status/freshness; protected job runner; responsive UI; deployment, tests and README. |
| P1 | more event types; pool migration candidates; dedicated Research Lab with reusable cohorts; holder/ownership context; daily briefing; public report revisions; printable report and derived-data export where permitted; bookmarks and optional authenticated research drafts. |
| P2 | WebSocket live updates, richer network graphs, optional LLM narrative drafting, optional onchain memo attestation, image/embeddable report cards, notifications, additional DEX support where the API explicitly supports it. |

P0 must include a **working** event study, not a visual placeholder. Aim for 100–250 discovered pools; start with 30–50 actively monitored pools and scale within budget. Aim for at least 20 eligible event observations across distinct tokens for the sample study, but never inflate or fabricate results to hit a target. A smaller real, clearly labeled exploratory study is preferable. If peer data are inadequate, display the reason and obtain a second real example with adequate coverage before claiming the peer comparison is complete.

## 3. Product workflows and information architecture

### 3.1 Primary journey: investigate and share

1. Open `/` and see the actual monitoring universe, latest refresh, event feed and featured report.
2. Filter by DEX, event type, period, severity (observed magnitude only), verification state or pool/token.
3. Select an event. Load `/investigations/[id]` with the market summary, annotated chart, replay control, evidence, comparative analysis and limitations.
4. Scrub the timeline, select an evidence marker, inspect the provider event and open its Solana explorer link. Change time window and benchmark.
5. Review the evidence coverage and matched-control methodology. If a metric is unavailable, inspect its explanation.
6. Use the protected research workflow to generate a report from the same frozen dataset; public readers can open published reports, copy links and inspect source references.

### 3.2 Research journey

Select a saved cohort and period, set event thresholds and horizons, preview sample/exclusions, run an asynchronous study, inspect effect distribution and results by horizon, then publish an immutable report revision. Never publish automatically just because a job succeeded: require explicit operator review. Public Research Lab can expose read-only precomputed studies at P0. P1 adds bounded interactive study configuration.

### 3.3 Routes

| Route | Behavior |
|---|---|
| `/` | Observatory and featured real study; not a marketing-only splash. |
| `/investigations` | Searchable, paginated event catalog, filters persisted in URL. |
| `/investigations/[id]` | Flagship replay, event context, evidence, comparisons, related events. |
| `/pools/[address]` | Pool identity, current snapshot, historical charts, related events, coverage. |
| `/research` | Published studies, featured cohort study, metrics, exclusions and distributions. |
| `/research/[id]` | Immutable study result, methodology and cohort details. |
| `/reports` | Public report archive, filter by type, period and search. |
| `/reports/[slug]` | Public report reader; latest published revision; explicit revision permalink. |
| `/reports/[slug]/[version]` | Frozen report version, shareable and printable. |
| `/methodology` | Formulas, thresholds, data sources, caveats, methodology versions. |
| `/status` | Sanitized provider status, freshness, monitoring coverage, last successful runs. |
| `/admin` | Protected operator console for ingestion, studies, draft review, publishing. |

All routes have real loading/error/empty states, not-found handling and breadcrumbs where useful. No authentication for public reads. P0 publishing uses the operator console or authenticated CLI only, not an anonymous write endpoint. Admin controls must be hidden from public navigation but also enforced server-side.

## 4. Technical architecture and repository

Use a single TypeScript application plus a durable database-backed worker. Do not create multiple unnecessary microservices. Recommended stack:

- Node.js current supported LTS compatible with chosen Next.js version; pin in `.nvmrc` and `engines`. pnpm with pinned package manager.
- Next.js App Router, React, TypeScript strict mode, Tailwind CSS, shadcn/ui (Radix-based accessible primitives), Lucide icons.
- TanStack Query for client data fetching and job polling; URL query params for shareable view state; local React state for replay controls. Zod schemas at boundaries.
- Lightweight Charts for candlesticks; ECharts or Recharts for distributions and comparative curves. Use one complementary chart library, not several redundantly. Dynamically load client-only charts, handle resizing and destroy chart instances/subscriptions on unmount.
- PostgreSQL (Supabase managed or local Docker); Drizzle ORM and migrations; `pg` or equivalent server-side driver. `decimal.js` for monetary math; numbers only for bounded chart rendering. UTC throughout.
- CoinGecko Pro REST API and Solana mainnet RPC (`@solana/kit` or typed JSON-RPC). Use server-only modules. REST is sufficient for P0.
- Vitest, Testing Library, Playwright, axe accessibility checks; ESLint, Prettier, CI.
- Vercel or comparable Node hosting for UI/API; separate scheduled Node worker on a supported host or managed cron invoking bounded authenticated job ticks. Local worker runnable with pnpm. Do not depend on Vercel Hobby minute cron or background tasks after HTTP response. Pick a scheduler that actually supports desired cadence, and document configuration and cost.

```text
CoinGecko REST   Solana mainnet RPC
      |                |
  adapters + schema validation + quota-aware request scheduling
      |                |
      +---- normalize / deduplicate / record provenance ----+
                              |
                        PostgreSQL
              snapshots / events / candles / trades / jobs
                              |
             deterministic analytics + evidence verification
                              |
                  investigations / studies / reports
                              |
                       Next.js API / UI
```

Suggested repository structure (adapt to existing repo but keep boundaries):

```text
aftershock/
  BUILD.md
  README.md
  LICENSE
  .env.example
  .gitignore
  .nvmrc
  package.json
  pnpm-lock.yaml
  next.config.ts
  tsconfig.json
  drizzle.config.ts
  docker-compose.yml
  .github/workflows/ci.yml
  src/
    app/
      (public)/layout.tsx
      (public)/page.tsx
      (public)/investigations/page.tsx
      (public)/investigations/[id]/page.tsx
      (public)/pools/[address]/page.tsx
      (public)/research/page.tsx
      (public)/research/[id]/page.tsx
      (public)/reports/page.tsx
      (public)/reports/[slug]/page.tsx
      (public)/reports/[slug]/[version]/page.tsx
      (public)/methodology/page.tsx
      (public)/status/page.tsx
      admin/
      api/v1/
      globals.css
      layout.tsx
      error.tsx
      not-found.tsx
    components/
      shell/ ui/ observatory/ replay/ charts/ evidence/ research/ reports/
    domain/
      models.ts schemas.ts constants.ts errors.ts
    server/
      config.ts auth/ db/ providers/coingecko/ providers/solana/
      repositories/ services/ ingestion/ jobs/ analytics/ reports/ telemetry/
    hooks/
    lib/
  db/migrations/
  scripts/
    probe.ts bootstrap.ts worker.ts tick.ts ingest.ts study.ts publish.ts
  tests/
    unit/ integration/ e2e/ fixtures/
  docs/
    ARCHITECTURE.md API_CAPABILITIES.md METHODOLOGY.md
    DATA_DICTIONARY.md OPERATIONS.md IMPLEMENTATION_STATUS.md
    SUBMISSION.md DEMO_SCRIPT.md
  public/brand/
```

Dependencies flow from UI/API into services, into repositories/providers; domain analytics are pure functions independent of Next.js, database, and React. Prevent client imports of server modules with `server-only`. Use dependency injection for clocks and provider clients to enable deterministic testing.

## 5. Environment, secrets and startup

Provide this `.env.example` with empty placeholders and safe local defaults. Validate env server-side at startup; distinguish mandatory configuration from optional capability flags. Do not prefix credentials with `NEXT_PUBLIC_`.

```dotenv
NODE_ENV=development
APP_URL=http://localhost:3000
DATABASE_URL=postgresql://aftershock:aftershock@localhost:5432/aftershock
# Direct DB URL if hosting requires a separate migration connection
DATABASE_DIRECT_URL=
COINGECKO_API_KEY=
COINGECKO_BASE_URL=https://pro-api.coingecko.com/api/v3
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_CLUSTER=mainnet-beta
# Generate high-entropy secrets; do not use example values in deployment
ADMIN_PASSWORD_HASH=
SESSION_SECRET=
CRON_SECRET=
MONITOR_POOL_LIMIT=50
CG_REQUESTS_PER_MINUTE=100
CG_DAILY_CREDIT_BUDGET=10000
CG_MONTHLY_CREDIT_BUDGET=400000
DISCOVERY_INTERVAL_MIN=60
SNAPSHOT_INTERVAL_MIN=5
LIQUIDITY_POLL_INTERVAL_MIN=15
MONITOR_HISTORY_DAYS=7
MAX_JOB_ATTEMPTS=5
DATA_RETENTION_DAYS=30
ENABLE_METEORA=false
ENABLE_LLM=false
LLM_API_KEY=
ENABLE_MEMO_ATTESTATION=false
```

The above operational budgets are conservative **application defaults**, not entitlements. Confirm actual plan allowance via `/key`, provider dashboard and documentation; use the lower of configured limits and actual remaining quota. If no real key exists, expose a setup-required status, fail live readiness checks, and allow only explicitly labeled test fixtures in development/test. Production never silently switches to fixtures. Do not put actual provider data in the public Git repository unless allowed by the provider's terms.

Scripts to implement:

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
# Fill secrets privately, generate admin hash with documented command
docker compose up -d db
pnpm db:migrate
pnpm probe
pnpm bootstrap
pnpm dev
# in another terminal
pnpm worker
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm build
```

Ensure CLI scripts load `.env.local` safely (e.g. `@next/env`) and accept explicit arguments. Document exact requirements and DB initialization; migration scripts must be idempotent with respect to already-applied migrations. Tests must use a distinct disposable database and cannot wipe production. Include `pnpm db:generate`, `pnpm format:check`, `pnpm tick`, `pnpm ingest`, `pnpm study`, `pnpm publish`, `pnpm admin:hash` and `pnpm test:live` (opt-in, quota-capped, no secrets logged). No default admin password or publicly writable database.

## 6. CoinGecko integration (mandatory)

### 6.1 Provider contract

Use `GET https://pro-api.coingecko.com/api/v3/...` with header `x-cg-pro-api-key` and `Accept: application/json`. Authenticate server side only. Use the onchain network ID `solana`; do not lowercase Solana addresses (case sensitive). Use `/onchain/networks/solana/dexes` to resolve real provider DEX IDs; do not guess string IDs. Resolve a valid PumpSwap pool from discovery and probe it. Discover market protocols from the network registry. Probe both documented direct-event integrations independently. Do not claim that the liquidity endpoint covers all Solana DEXes.

Define provider methods with normalized inputs/outputs; do not expose raw provider response shapes to the frontend.

| Method | Path relative to `/api/v3` | Use |
|---|---|---|
| ping, keyUsage | `/ping`, `/key` | Connectivity and quota; protect raw key response. |
| dexes | `/onchain/networks/solana/dexes` | Resolve DEX IDs. |
| discover | `/onchain/pools/megafilter` | Deterministic paged discovery; verify documented network/DEX/filter keys and ordering. |
| newPools | `/onchain/networks/solana/new_pools` | Add newly observed pools. |
| trendingPools | `/onchain/networks/solana/trending_pools` | Discovery supplement only; not unbiased research universe. |
| pool | `/onchain/networks/solana/pools/{address}` | Pool metadata and current metrics. |
| multiPools | `/onchain/networks/solana/pools/multi/{addresses}` | Batch snapshot fetch; respect documented batch size. |
| searchPools | `/onchain/search/pools` | Debounced, bounded search; network-filtered. |
| tokenPools | `/onchain/networks/solana/tokens/{address}/pools` | Cross-pool context; migration candidates P1. |
| liquidityEvents | `/onchain/networks/solana/pools/{address}/liquidity_events` | Actual add/remove events; P0 core. |
| poolCandles | `/onchain/networks/solana/pools/{address}/ohlcv/{timeframe}` | Reconstruct USD prices and volume. |
| rangeTrades | `/onchain/networks/solana/pools/{address}/trades/range` | Exact investigation trade windows. |
| recentTrades | `/onchain/networks/solana/pools/{address}/trades` | Optional supported recent fallback; disclose shorter coverage. |
| solBenchmark | `/coins/solana/market_chart/range` | SOL/USD benchmark; validate returned resolution. |
| tokenInfo | `/onchain/networks/solana/tokens/{address}/info` | Optional token metadata. |
| topHolders | `/onchain/networks/solana/tokens/{address}/top_holders` | P1 current address concentration, not historical ownership. |
| holderHistory | `/onchain/networks/solana/tokens/{address}/holders_chart` | P1 historical holder count; verify plan and parameters. |

Source: official [endpoint overview](https://docs.coingecko.com/reference/endpoint-overview). Read each linked endpoint for its current query params and entitlement. Do not force calls to optional endpoints if unsupported.

### 6.2 Liquidity events — exact documented shape and handling

Reference: https://docs.coingecko.com/reference/pool-liquidity-events-contract-address

- Documented support as of this specification: Solana PumpSwap and Meteora DAMM v2; history from May 2026. Other DEX/network combinations can return 400. Analyst or above required. `200` + empty array is a successful query with no returned events, not a provider failure.
- Query `per_page=50` (documented max), optional `kind=add|remove`, `volume_in_usd_greater_than`, `cursor`. For replenishment and complete studies, omit filters that would hide smaller adds/removes. There is no documented `from`/`to` filter here: use cursor pagination, persist watermarks and bound backfill locally. Verify returned ordering before stopping at a cutoff; if coverage cannot be established, label partial.
- Normalize `data[].id` as provider event ID; attributes include `block_number`, `tx_hash`, `tx_from_address`, `block_timestamp`, `kind`, base/quote token addresses and amounts, base/quote USD prices, `volume_in_usd`. Both amounts positive; direction comes from `kind`. `volume_in_usd` already combines both legs; never double it.
- Pass `meta.next_cursor` unchanged; null means exhausted. Detect repeated cursors. On an expired cursor, restart from the first page with deduplication and a bounded retry, not a busy loop. Persist pages incrementally. Multiple events can share a signature; dedup by provider ID + pool, not signature alone.
- Do not count snapshot reserve decreases as actual liquidity removal. A reserve can lose USD value solely from price changes. Use observed events, not inference, for gross withdrawal/addition totals.

### 6.3 Range trades and OHLCV

Trade documentation: https://docs.coingecko.com/reference/pool-trades-contract-address-range

- Use `from`/`to` inclusive (UTC ISO or documented Unix format), maximum 30 days per request, neither in future. Split and deduplicate adjacent ranges. `per_page` up to documented limit (300 as of reviewed documentation); use `meta.next_cursor`. Cap pages per job and mark incomplete coverage if a cap hits. `include_anomalous` defaults false; explicitly document chosen filter. For research, request flagged records if available and persist the flag; compute primary metrics excluding flagged records, with sensitivity results if appropriate. Never interpret a provider anomaly flag as proof of wrongdoing.
- Normalize `tx_hash`, `tx_from_address`, `block_timestamp`, token in/out addresses, amounts, USD volume, kind and `is_anomalous` when provided. Determine direction relative to the explicitly selected research token; validate token identities, do not assume pool base always equals research token or sender always equals unique human trader.
- OHLCV documentation: https://docs.coingecko.com/reference/pool-ohlcv-contract-address. Use `minute` with `aggregate=5` for P0 event windows, `hour` for longer contexts, `currency=usd`, `token=<research token address>` where supported, `before_timestamp` in seconds, documented `limit` (up to 1000; verify). Normalize arrays `[timestamp, open, high, low, close, volume]` and sort ascending. Use closed buckets only for metrics; no future candle leakage. Preserve gaps; if API includes empty intervals, flag synthetic/empty candles and never treat as observed trades. Reject nonpositive price and impossible OHLC relationships. Use precise UTC bounds and dedup by pool/token/granularity/start.
- Benchmark: fetch SOL/USD using `vs_currency=usd`, `from`, `to` and verified supported interval. Align using latest observation at/before target time with explicit max staleness. If resolution too coarse for a horizon, report unavailable. A verified SOL/stablecoin pool OHLCV can serve as separately labeled fallback only if documented and consistently used; never silently interpolate or substitute.

### 6.4 Robust request layer

Implement typed request adapter with allowlisted host/routes, validated parameters, abort timeout (e.g. 12s), concurrency cap (e.g. 4), shared token bucket/DB lease for quota across worker instances, response-size cap, exponential backoff with jitter on 429/5xx/network failures and `Retry-After` support. At most 3 immediate attempts per request, then defer via job. 401/403 -> configuration/entitlement error; unsupported 400 -> capability error; 404 -> resource unavailable; do not retry permanent errors. Redact all credentials, including RPC URL query tokens. Reject arbitrary user URLs (SSRF). No browser-to-provider direct requests.

Persist `source`, endpoint template, sanitized parameters, fetchedAt, relevant provider timestamps, schema/version, normalized item IDs, response hash where allowed, coverage metadata and error reason. Cache snapshots by policy; stale-while-revalidate only for public read models. Keep raw payloads only if permitted and time-limited, never publicly serve a raw API proxy. Deduplicate concurrent equivalent requests and instrument credits. Check key usage periodically, adapt polling budget, suspend noncritical jobs at 80% budget and stop at 95% until next permitted reset/owner action. No workarounds or multiple keys to circumvent restrictions.

### 6.5 Attribution and data rights

Display linked `Powered by CoinGecko API` or approved text attribution on every market-data chart/card/table/report/share asset, including print output. Use official logo assets only if following brand guidelines. Add explicit Solana RPC/Explorer attribution in evidence panels. Reference https://brand.coingecko.com/resources/attribution-guide and current API terms. Do not resell, republish bulk raw provider datasets, or share API access. Use bounded derived results and source references for public reports. Restrict exports to allowed derived outputs; if unclear, disable export and document it. Retain data only as permitted; complimentary access expires 31 Dec 2026, so disclose stale data and implement a real reconfiguration/renewal path. Do not imply perpetual live access.

## 7. Solana integration and evidence semantics

Use mainnet-beta, not devnet, for historical market transactions. Source: https://solana.com/developers/docs/rpc/http/gettransaction.

1. Base58-decode and validate pool/mint/account IDs as 32 bytes and signatures as 64 bytes using a reliable library. Do not infer identity from symbols, truncated addresses, or wallet labels.
2. Fetch `getTransaction(signature, { commitment: 'finalized', encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 })` via trusted RPC; handle unsupported transaction versions honestly (upgrade only after verifying support). Public RPC may rate-limit or lack archive history; allow configurable archive provider. Null result -> not available yet or not retained, not a failed transaction. Check `meta.err`, block time, slot, returned signature and account keys (including lookup-table loaded accounts where relevant).
3. Store source, signature, observed provider event ID, slot, blockTime, outcome, account match, relevant program IDs/instructions, retrievedAt, verification details. Compare timestamps and slot when provider semantics are confirmed; do not assume `block_number` is slot until verified. Time discrepancies are evidence warnings.
4. Verify pool/program/vault association with authoritative, versioned DEX documentation or IDL. For balance movement verification, inspect pre/post token balances at vault accounts, mints, decimals, relevant instructions and inner instructions, and known program mapping. Do not equate arbitrary token balance changes with LP withdrawal. P0 only requires transaction existence/success and contextual account relationship with independently retrievable evidence; full instruction-level semantic verification is a stronger optional level, never mislabel it.
5. Show separate fields: `rpcStatus = not_checked | pending | found_success | found_failed | unavailable | mismatch`, `poolAssociation = matched | not_established | mismatch`, `semanticStatus = not_checked | corroborated | inconclusive | mismatch`. Display "Transaction found" for RPC success, "Pool association corroborated" only after valid association, and "Withdrawal corroborated" only after supported semantic checks. An RPC signature alone does not prove event type, value, causation or fraud.
6. Link to `https://explorer.solana.com/tx/{signature}` and `https://explorer.solana.com/address/{address}`; mainnet default. Render external link icon and copy action. Never embed a fake signature or label provider-only evidence as independently verified.
7. Add optional Memo attestation only after P0: hash a canonical, versioned published report payload using SHA-256 and use the standard Memo program; require wallet consent and preview of message/network/fee. Store confirmed signature separately. It proves registration of that digest, not report accuracy. Do not require this for normal research; do not send automated transactions or hold private keys.

## 8. Persistence, schemas and integrity

Use SQL migrations and typed schema; all UTC timestamps `timestamptz`; exact USD/quantities `numeric` with documented precision or validated decimal strings; onchain integer quantities use numeric/bigint (not JS floats). UUID internal IDs except natural keys as appropriate. All address fields preserve case. No hardcoded real observations in migrations.

Required logical tables (implement actual constraints, indexes and foreign keys):

| Table | Required fields and keys |
|---|---|
| `tokens` | `(network,mint)` PK; symbol/name nullable, decimals nullable, metadata/source, updated_at. |
| `pools` | `(network,address)` PK; DEX ID, base/quote mint FKs, created_at nullable, discovered_at, monitoring_enabled, status, discovery source. |
| `pool_snapshots` | pool FK, captured_at, provider_as_of nullable, reserve_usd, price_usd, volume_24h, tx_counts, source_ref; unique(pool,captured_at/bucket); index(pool,captured_at desc). |
| `liquidity_events` | pool FK, provider_id, signature, actor address nullable, event_time, slot/provider block number, kind, mints, token amounts, USD prices, total USD, source_ref; unique(pool,provider_id); index(pool,event_time), index(signature). |
| `trades` | pool FK, provider_id, signature, event_time, actor, from/to mints, amounts, USD volume, anomaly flag nullable, source_ref; unique(pool,provider_id); index(pool,event_time). |
| `candles` | pool FK, research mint, currency, interval_seconds, bucket_start, O/H/L/C/V, is_empty/quality, source_ref; unique(pool,mint,currency,interval,bucket_start); index(pool,mint,bucket_start). |
| `benchmark_points` | benchmark_id, timestamp, USD price, resolution/source; unique(benchmark_id,timestamp). |
| `source_records` | id, provider, endpoint_template, sanitized query json, fetched_at, provider_time nullable, response_digest nullable, schema_version, coverage status, expiry; no credentials. |
| `coverage_windows` | pool/benchmark scope, data_kind, from/to, completed_at, status complete/partial/unavailable/unsupported, reason, source_refs; index(scope,kind,from,to). |
| `monitor_cohorts` | id, name, discovery criteria JSON, selection seed/order, as_of, methodology_version, created_at. |
| `cohort_members` | cohort FK, pool FK, research_mint, included_at, exclusion_reason nullable, discovery_source, pre-event features nullable; unique(cohort,pool). |
| `investigations` | id UUID, deterministic event_key unique, pool FK, research mint, trigger_event FK, event type, t0, status, severity_label, methodology_version, data_as_of, created_at, updated_at. |
| `investigation_evidence` | investigation FK, source_record FK nullable, signature nullable, provider event/trade ref, evidence kind, status, claim_scope, details JSON, fetched_at; unique logical evidence key. |
| `rpc_transactions` | signature PK, slot, block_time, outcome, sanitized normalized evidence, retrieved_at, status; bounded retention. |
| `investigation_metrics` | investigation FK, methodology_version, metric_key, horizon_seconds nullable, value numeric nullable, unit, status, reason, source_ids JSON, inputs metadata, computed_at; unique(investigation,version,metric,horizon) with null-safe key. |
| `study_runs` | id, cohort FK, fixed params JSON, as_of, status, methodology_version, input_digest, started_at, finished_at, result JSON or immutable result ref, coverage/exclusions, error_code. |
| `study_observations` | study FK, investigation FK, token mint, t0, horizon, event_return, benchmark_return, peer_return, adjusted values, matched pool IDs, inclusion/quality flags, source refs; unique(study,event,horizon). |
| `reports` | id, unique slug, title, state draft/published/archived, latest_version, created_at. |
| `report_versions` | report FK, version, canonical sanitized payload JSON, digest, methodology_version, study/investigation refs, published_at nullable, supersedes_version nullable; unique(report,version); immutable after publish. |
| `jobs` | id, unique idempotency_key, type, payload JSON, priority, status, attempts, run_after, lease_until, lease_owner/token, last_error_code, created_at, updated_at. |
| `job_runs` | job FK, attempt, start/end, status, counts, sanitized error; unique(job,attempt). |
| `provider_health` | provider, last_success, last_attempt, status, error_code, usage counters, updated_at. |
| `admin_sessions` | hashed opaque session ID PK, expiry, created_at, revoked_at nullable. |
| `audit_log` | admin action, target ID, timestamp, outcome, sanitized metadata. |
| `rate_limits` | scope + window key PK, count, expires_at; atomic update. |

For composite pool keys use consistent FK design or surrogate pool ID with unique natural key. Add check constraints: nonnegative volume/amount, positive price, valid enums, valid ranges, `low <= min(open,close)` and `high >= max(open,close)`. Missing stays null, not zero. Foreign keys prevent reports referencing nonexistent studies. Published report versions must be protected against silent updates (service + DB trigger or permissions); corrections create new versions. Record schema migration version. Index feed `(t0 desc,id)` and filter columns. Use transactions for related writes and job completion. Database service credentials only server-side; no public Supabase service-role key or direct browser writes. If Supabase exposes schemas via REST, enable RLS/deny public access or isolate private schema.

### 8.1 Shared read models (illustrative TypeScript contracts)

Implement exact equivalents with Zod, including runtime validation. Serialize decimals as strings, ISO UTC dates, null for unavailable. Status/reason fields are mandatory for null metrics.

```ts
type DataStatus = 'complete' | 'partial' | 'unavailable' | 'unsupported' | 'pending';
type Metric = {
  key: string; value: string | null; unit: 'usd' | 'percent' | 'percentage_points' | 'ratio' | 'count';
  status: DataStatus; reason: string | null; asOf: string;
  methodologyVersion: string; sourceIds: string[]; sampleSize?: number;
};
type Provenance = {
  id: string; provider: 'coingecko' | 'solana_rpc' | 'aftershock';
  observedAt: string | null; fetchedAt: string; sourceUrl?: string;
  classification: 'observed' | 'calculated' | 'inferred';
  quality: DataStatus; note?: string;
};
type EventSummary = {
  id: string; poolAddress: string; tokenMint: string; symbol: string | null;
  dexId: string; kind: 'liquidity_withdrawal' | 'liquidity_addition' | 'price_anomaly' | 'trade_concentration' | 'migration_candidate';
  t0: string; magnitudeUsd: string | null; severity: 'large' | 'moderate' | 'observed' | 'unclassified';
  dataAsOf: string; coverage: DataStatus; rpcStatus: string;
  investigationStatus: 'detected' | 'enriching' | 'ready' | 'partial' | 'failed';
};
type TimelinePoint = {
  id: string; time: string; kind: 'liquidity_add' | 'liquidity_remove' | 'trade' | 'price_marker';
  usd: string | null; signature: string | null; sourceId: string;
  classification: 'observed' | 'calculated' | 'inferred';
};
type InvestigationDetail = {
  event: EventSummary; metrics: Metric[]; timeline: TimelinePoint[];
  coverageWindows: { kind: string; from: string; to: string; status: DataStatus; reason?: string }[];
  evidence: Provenance[]; limitations: string[];
  replayWindow: { from: string; to: string; intervalSeconds: number };
};
```

## 9. Ingestion, scheduler, jobs and coverage

### 9.1 Bootstrap and steady-state pipelines

- `probe`: test connectivity and actual entitlement; discover DEX IDs, one real supported pool, liquidity page, range trades, OHLCV, benchmark, RPC transaction from observed signature. Save capability matrix without secrets. Missing permission on liquidity events is a P0 blocker; do not pretend alternative reserve heuristics are equivalent.
- `bootstrap`: define research universe, persist discovery method/ordering and cohort timestamp, select supported pools, fetch initial snapshots, backfill liquidity events within configured time horizon with bounded pages, enqueue enrichment. Use a deterministic selection order, not just trending. Record every excluded pool and reason. No fixed expectation of 250 pools if actual access or data availability is lower.
- `discover`: scheduled hourly, bounded Megafilter pagination, plus new-pools feed; preserve earlier cohort membership. Do not replace old cohorts with today's survivors. Limit monitoring universe by explicit criteria and budget.
- `snapshot`: every 5 minutes default, batch pool fetches and persist snapshots with capture time; do not treat capture time as exchange event time. Avoid recording stale cached observations as fresh provider observations.
- `poll_liquidity`: every 15 minutes default across monitored pools; ingest both kinds, overlap cursor fetch windows safely, detect new qualifying removals; persist coverage and watermark only after sufficient coverage is confirmed.
- `enrich_event`: collect OHLCV, complete trade window where possible, relevant transactions and benchmark; get pre-event reserve if reliable; calculate metrics; set state `ready` or `partial`. Backfill post-event horizons when they mature.
- `study`: freeze cohort, parameters, as-of and observations; compute reproducible results; store exclusions and coverage. Never overwrite completed run inputs/results.
- `report`: generate deterministic draft from frozen study/investigation; operator review then publish. `cleanup`: remove expired raw records/cache only where permitted, maintain references needed for reports in permitted form. `health`: usage/freshness checks.

### 9.2 Job execution mechanics

Implement durable jobs with `SELECT ... FOR UPDATE SKIP LOCKED` in transaction, lease token, lease expiry and heartbeat if needed. Idempotency keys e.g. `snapshot:cohortId:UTCbucket`, `liquidity:pool:bucket`, `enrich:eventId:horizon:methodVersion`, `study:inputDigest`. Reclaim expired leases, reject stale lease completion, retry transient failures with jitter and max attempts, move terminal failures to visible failed queue. If scheduler runs overlap, uniqueness + locks prevent duplicate work. Checkpoint pagination; each job slice should be bounded (e.g. <= 25 s on serverless tick, <= 3–5 pages before continuation). Worker never assumes long-lived in-memory state for correctness. Schedule next tick or due jobs via actual host configuration. CLI can run one tick or continuously with graceful shutdown. Admin can retry with audit entry, not duplicate data.

Coverage is a first-class output: for each requested window identify whether pages reached boundaries/exhaustion, caps hit, endpoint unsupported, gaps, timeouts or source granularity incompatible. Distinguish zero events in a completely covered interval from no data due to failure. Do not mark `complete` simply because one HTTP request returned 200. For liquidity API without time filters, only claim covered time ranges when pagination/ordering and boundaries support that claim; otherwise partial. A public page always includes dataAsOf, last successful collection, and stale status.

### 9.3 Quota estimate and defaults

With 50 pools at 15-minute liquidity polling, first pages alone ~4,800 requests/day; batch snapshots (e.g. 30 per request only if allowed) ~576/day; discovery, pagination, enrichments and retries add more. Actual credits may differ by endpoint; measure. At 250 pools, naive per-pool 5-minute polling is wasteful. Stagger jobs, batch snapshots, prioritize confirmed event investigations, adapt polling tiers and pause when budget threshold reached. Cache benchmark per window and align common time ranges. Limit live search to 3+ chars, debounce 400 ms, max page size 50; use stored pools first and provider lookup only when needed. Explicitly mark cadence; call app "live" only to the extent the timestamps support it (periodically refreshed, not tick-level real-time).

## 10. Analytics engine — deterministic, versioned and testable

All computations must be pure TypeScript functions with validated inputs and outputs, separate from UI and providers. Use `methodologyVersion = '1.0.0'` initially, store exact thresholds/configuration with every result, and increment version when changing semantics. Use decimal math, finite checks, explicit units, and precise time alignment. Round only for display. All thresholds below are proposed research defaults, not established market laws or calibrated fraud probabilities.

### 10.1 Event detection and categorization

P0 trigger: observed `kind=remove` with combined USD amount >= $5,000 **or** reliable LWI >= 20% and amount >= $500. Set large magnitude when amount >= $25,000 or reliable LWI >= 50%; otherwise moderate. Keep all source events in the covered window where permitted, even when they are below display thresholds. If reserve baseline is missing, USD criteria still apply; relative magnitude is unavailable. If USD value missing, no USD-based trigger. Group related removals by pool into optional 15-minute clusters for feed presentation, but preserve each event ID and never double count cluster and member events. P0 study uses first qualifying removal per token in a fixed 24-hour exclusion window; subsequent shocks in follow-up are flagged and included in sensitivity analysis, not silently erased. Investigation key = hash of network, pool, provider event ID and detector version. Re-enrichment updates metrics but not original event identity.

P1 detectors (configurable; test individually):

- Price anomaly: absolute 30-minute return >= 25% with adequate trade/candle coverage and baseline; no event inferred solely from stale prices.
- Volume anomaly: current closed 15-minute volume > 3x median of previous 24 eligible closed buckets, minimum absolute USD volume and sample floor; missing/zero baseline yields unavailable, not infinite.
- Trade concentration: observed address HHI >= 0.25, at least 20 trades and minimum coverage; label "concentrated observed trading" and not manipulation.
- Pool migration candidate: same research mint in two distinct supported pools, temporally close observed removal and addition, matched actor or stronger transaction relationship when available, and comparable value. Show both source events, actual times, values, asset identities and missing links. Do not claim funds moved between pools absent transaction tracing. If ambiguous, label candidate only. No guaranteed classification of rug pulls.

When multiple detectors overlap, link related events rather than assign a single exclusive cause. Sort by event time by default; optional magnitude sorting shows known USD amounts first, unknown last.

### 10.2 Liquidity Withdrawal Intensity (LWI)

`LWI = 100 * observed_removed_usd / reliable_pre_event_reserve_usd`

- `observed_removed_usd` is the provider's combined amount for the trigger, or sum of nonduplicated member removals for a labeled cluster.
- A pre-event reserve is a snapshot captured **before** t0 (strictly before), within 10 minutes by default, with acceptable freshness and matching pool identity. For historical cases without such a snapshot, use a separately validated DEX-specific vault reconstruction valued at documented pre-event prices only if implemented and tested. Never use today's reserve or OHLCV as historical reserve.
- If baseline is absent/nonpositive/stale, LWI null with reason `PRE_EVENT_RESERVE_UNAVAILABLE`. If LWI > 100%, flag value consistency issue; do not clamp it to conceal the issue. Show numerator, denominator, timestamp, source and baseline method. Exclude inconsistent relative metrics from primary cohort summaries.

### 10.3 Price and benchmark response

Let `P0` = latest valid completed USD price bucket ending at/before t0, within 10 minutes of event for 5-minute bars. Let `Ph` = latest valid completed bucket ending at/before t0+h, within the same allowed lag, using a price observed after t0. Use close timestamp = bucket start + interval, not bucket start as if close were known then. Store actual matched timestamps/lag. Exclude artificial empty buckets if no observed price supports them. For long horizons prefer consistent resolution and disclose changes.

`R_pool(h) = 100 * (Ph/P0 - 1)`

`R_SOL(h) = 100 * (SOLh/SOL0 - 1)`

`AR_SOL(h) = R_pool(h) - R_SOL(h)` (percentage points, not percent relative change).

Supported horizons: 5m (only if sufficient resolution), 30m, 1h, 6h, 24h. If horizon > frozen asOf, `pending`. If denominator <= 0, gap, no valid bar or SOL resolution insufficient, null with reason. Use same USD currency. Report raw and adjusted values separately. Benchmark-adjusted return is a simple difference, not a beta-adjusted causal abnormal return.

Illustrative unit test: P0=1, P1=0.60, SOL0=100, SOL1=95 -> pool return -40%, SOL return -5%, difference -35 pp. This is a synthetic test vector, not market research.

### 10.4 Observed Trading Concentration (HHI)

For trades in `[t0, t0+h]` with qualifying coverage and provider-reported address, `v_i = sum(USD volume for address i)`; `s_i=v_i/sum(v)`; `HHI=sum(s_i^2)`, range 0..1. Also calculate top-1/top-5 observed address share, buy/sell USD relative to research mint and unique observed address count. Never call address count human trader count. Exclude anomalous flagged records from primary estimates and show counts/exclusions. If unknown actor volume >10% or pagination incomplete, mark partial and don't present the result as a complete window estimate. Minimum sample 20 trades for interpretation; below threshold may show descriptive counts, not concentration classification. No denominator -> null, not 0. Examples: equal 4 actors => 0.25; all observed volume from one => 1.0. Router/aggregator addresses may group unrelated users.

### 10.5 Liquidity Replenishment Ratio (LRR)

`LRR(h) = sum(observed gross additions after trigger through horizon h) / trigger_removed_usd`.

Only calculate when liquidity event coverage for the full interval is adequate, values known, and denominator positive. Use strict after-t0 ordering; same-second ambiguous events are disclosed/excluded unless sequence established. Include additions from any actor, not necessarily original withdrawer. Allow >1.0 (more gross additions than initial removal). Distinguish gross replenishment from net flows and USD reserve recovery. Also calculate `net_liquidity_flow_usd = sum(adds) - sum(removes)` in a clearly defined interval, using provider event-time USD values. It is not equivalent to reserve change due to prices and swaps.

### 10.6 Evidence coverage, confidence and narrative

Define required checks per event type: source liquidity record, price baseline, selected post-event price, benchmark alignment, historical reserve baseline (for LWI), trade coverage (for HHI), liquidity follow-up coverage (for LRR), transaction existence, pool association and peer matching if relevant. Each is `pass | partial | missing | pending | not_applicable` with reason. `EC = 100 * count(pass) / count(applicable checks)`. Display numerator/denominator plus missing/pending reasons and a note that this measures completeness, not correctness, fraud probability, or a confidence score. Pending counts as not passed; not_applicable excluded; zero denominator -> unavailable. A low coverage score should never become a high risk score.

Narrative engine emits typed claim objects containing text template, computed parameters, classification (`observed | calculated | inferred`), source IDs, metric keys, time window and limitations. Examples: "CoinGecko recorded a liquidity removal of [amount] at [time]." "The pool's observed 1h return was [value], [delta] percentage points relative to SOL." "The timing is consistent with a liquidity shock; the data do not establish cause or intent." Never use words like confirmed rug pull, insider manipulation, criminal actor, wash trading proven or guaranteed crash prediction without adequate independently established evidence; P0 should not make those claims at all. Market data is informational, not investment advice.

## 11. Comparative event study — signature research feature

Implement reproducible observational matched-control analysis, not a generic score. Do not call it causal inference or predict future outcomes. The goal is to contextualize market responses to observed large liquidity withdrawals.

### 11.1 Cohort definition and bias control

- Save immutable cohort selection parameters, discovery asOf, network, DEX IDs, listing/creation period, page ordering, page cap, filters, membership, eligibility/exclusion reasons, coverage limitations. Select from deterministic discovery, not only today's trending survivors. Keep inactive/delisted observations when available. Retrospective API discovery cannot prove a full historical universe; label "discovered sample" and discuss survivorship, indexer/availability and selection bias. A prospective cohort built now provides stronger coverage going forward.
- For each eligible research token choose primary pool using **pre-event** available liquidity and deterministic address tie-break. Avoid multiple same-token pools as independent observations. If no credible primary selection data exists, explicitly use discovery-designated pool and disclose limitation. Use one first eligible event per token per 24h as primary; for aggregate independence prefer earliest eligible event per token for the sample report or cluster by token. Record choice.
- Require event time, source event value, aligned pre/post prices and benchmark where adjusted return is used. Require adequate liquidity coverage to classify no-shock controls. Missing baseline reserve excludes relative withdrawal analysis but not dollar-triggered raw returns. Do not drop losses because market ceased trading; count unobservable outcomes separately, not zero. Store complete exclusion flow counts.

### 11.2 Matching protocol

For each treated pool at t0, candidate control pools must:

1. Exist before t0, share DEX and compatible quote type if available, have a different research token mint, and meet baseline price/coverage requirements.
2. Have adequate liquidity-event coverage over a predeclared baseline interval (e.g. t0-1h to t0) and no qualifying shock in that baseline. Select using **pre-event** information only. A post-t0 control shock must not silently disqualify it based on future information; flag it and show sensitivity excluding such controls, explicitly labeled.
3. Match on pre-event `log1p(reserve_usd)` (only if valid historical reserve), `log1p(trade_volume_usd)` over previous 1h, age in days, and volatility from previous closed returns. Use robust standardization (median/MAD or fixed documented scaling), exact same DEX/quote, and deterministic nearest-neighbor distance. Predeclare calipers (e.g. reserve ratio 0.2..5, age within factor 3 after +1 day, or fixed documented standardized distance <= 2.5). For a historical study without reserve snapshots, use separately labeled reduced-feature matching on pre-event volume, age, volatility; never use current reserve as historical feature. Do not mix full and reduced match outputs without disclosure. Minimum 3 controls, up to 5, ties by pool address. No controls from same mint. Record match distances, feature coverage, unmatched reasons and selection mode.
4. Calculate aligned returns for controls at the exact same t0 and horizons. Use median control return per event/horizon; require >=3 valid returns for that horizon, else null. Do not choose controls based on realized returns. Show match quality table and sensitivity by matching mode.

`AR_peer(h) = R_event(h) - median(R_controls(h))` in pp.

Example synthetic test: event -40%; controls [-6,-3,0] -> median -3%, adjusted -37 pp. Publish actual sample result only after real collection.

### 11.3 Study outputs

- Count discovered pools, eligible pools, unique tokens, qualifying events, matched events, missing outcomes by horizon, excluded counts/reasons. Denominators for every percentage. Study period and asOf. Cohort composition by DEX and age bucket.
- By horizon: median raw return, median SOL-adjusted return, median matched-adjusted return, IQR (document quantile interpolation), proportion negative, median gross removal and LRR among eligible observations. Each includes sample size and unit. Use per-event deltas then aggregate; do not subtract group medians as if identical to median individual differences.
- Chart normalized price paths (base 100) on relative time grid, median curves and IQR bands, with count at each timestamp. For missing values leave gaps. For fair primary comparisons, same included events and controls for treated/control curves at each horizon; label varying sample sizes. Avoid displaying average price across unrelated tokens in dollar units.
- Distribution plot/box plot with individual points, no false precision. Optional bootstrap uncertainty with seeded resampling by token, adequate n and explicit exploratory labeling; if sample too small, show descriptive stats only (e.g. n<10: no uncertainty interval). Never report invented statistical significance.
- Include sensitivity: thresholds ($2.5k/$5k/$10k where data allows), matching mode, post-shock control contamination, anomalous trades where relevant, missing outcomes. If small study only primary results required, list sensitivity not run. Clearly distinguish exploratory comparisons from pre-registered hypotheses.
- Persist `inputDigest` using canonical serialization of params, cohort membership, relevant normalized inputs/IDs and asOf; keep method version and exact code commit for report. Freeze study result. Re-run identical inputs must produce same metrics and digest excluding generated timestamps/IDs. Record limitations of reconstructing data once API access expires/retention changes.

### 11.4 First real research publication

Title: **Anatomy of a Liquidity Shock: How Solana's Long-Tail Markets Respond to Major Liquidity Withdrawals**.

Use a real covered period, one or more supported DEXes (explicitly state the observed DEX composition), documented discovered sample and true results. Target 100–250 discovered pools, but adjust to capacity. Select a compelling actual event for replay and another contrasting event if possible. Publish observed counts and denominators, price-response charts, control comparison, replenishment when coverage permits, independent transaction evidence and limitations. If no qualifying event found, broaden discovery or time window within quota and documentation rather than create fake cases. If benchmark or controls fail, choose another valid real case; document failures and do not describe incomplete features as done. Never cherry-pick a headline based solely on spectacular losses; describe how example was selected. Produce a report generator, not just a hardcoded article.

## 12. Backend application API

Implement versioned Next.js route handlers with strict schemas and documented responses, REST conventions, stable pagination and UTC. All public reads use stored/derived data; do not make expensive upstream calls per page view. Public search may invoke a tightly bounded cached provider lookup. Return clear status even if provider is down. Use `Cache-Control` appropriate for public derived views (e.g. 30–60 s with SWR), immutable versioned reports (longer only where data rights permit), `no-store` for protected/private data. ETag based on revision where useful.

Response envelope:

```json
{"data":{},"meta":{"asOf":"2026-12-12T00:00:00Z","freshness":"fresh","coverage":"complete","requestId":"...","nextCursor":null}}
```

Timestamp above is a format example, not an actual data claim. Error envelope:

```json
{"error":{"code":"INVALID_INPUT","message":"Choose a valid pool address.","retryable":false,"requestId":"..."}}
```

Codes: 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict, 429 rate limit with Retry-After, 503 temporarily unavailable, 500 unexpected error sanitized. Return 202 for accepted async jobs with job ID/poll URL, 200 for already-cached matching result. Avoid exposing internal stack traces or provider secrets. For partial data return 200 with explicit coverage; distinguish true empty sets.

| Method and path | Inputs / result |
|---|---|
| GET `/api/v1/overview` | period; counts, sampled flow totals, monitored universe, last run, featured event/report, coverage. |
| GET `/api/v1/events` | cursor, limit <=50, from/to, dex, kind, verification, search, sort; EventSummary array. |
| GET `/api/v1/events/:id` | InvestigationDetail; no unlimited raw provider data. |
| GET `/api/v1/events/:id/replay` | bounded preset window (30m/1h/6h/24h), interval; candles, benchmark series, volume, liquidity events, measured reserve snapshots, markers, coverage. Default t0-1h to t0+6h, truncated to asOf. |
| GET `/api/v1/events/:id/evidence` | paginated normalized claims, provider source refs, RPC statuses, tx links, timestamps, limitations. |
| GET `/api/v1/events/:id/comparison` | horizon, methodologyVersion; peer IDs, match features, relative series, metrics and exclusions. |
| GET `/api/v1/pools` | cursor, filters; stored pools with coverage. |
| GET `/api/v1/pools/:address` | pool details, snapshot, related events. |
| GET `/api/v1/pools/:address/candles` | allowlisted preset window/granularity; capped response. |
| GET `/api/v1/search` | q (3..100 chars), type optional; matching event, pool, token and report records; local first. No arbitrary external URL. |
| GET `/api/v1/studies` | public completed/published studies, cursor. |
| GET `/api/v1/studies/:id` | frozen public study, aggregate results, sample/exclusions, method, bounded observation pages. Unpublished studies restricted. |
| GET `/api/v1/reports` | cursor, filters, published metadata only. |
| GET `/api/v1/reports/:slug` | published latest or explicit `version`; canonical report view. |
| GET `/api/v1/status` | sanitized provider availability, last successful refresh, monitoring coverage, methodology version; no secrets or sensitive infra. |
| GET `/api/health/live` | process alive. |
| GET `/api/health/ready` | DB migrations and key integration readiness; 503 if P0 configuration not ready; no raw key info. |
| POST `/api/v1/admin/login` | password; session cookie; rate limited. |
| POST `/api/v1/admin/logout` | revoke session and clear cookie. |
| POST `/api/v1/admin/jobs` | authenticated allowlisted job kind + bounded validated payload; 202 + ID. |
| GET `/api/v1/admin/jobs/:id` | progress, counts, sanitized errors; auth. |
| POST `/api/v1/admin/studies` | cohortId, date range, thresholds, matching config, horizons; 202. |
| POST `/api/v1/admin/reports` | validated investigation/study reference; create deterministic draft. |
| PATCH `/api/v1/admin/reports/:id` | draft-only editorial text, not mutable computed values; validate input and sanitize. |
| POST `/api/v1/admin/reports/:id/publish` | explicit review confirmation and expected draft revision; immutable publication. |
| POST `/api/internal/tick` | scheduler bearer secret; bounded job processing and due-job enqueue; auth separate from admin. |

Use cursor pagination with stable sort + unique tie-break, opaque encoded validated cursor and bounded limit. No offset drift on changing event feed. Validate UUID/slugs, ISO range bounds, supported networks, enums and address bytes. Encode query params safely. Disallow unbounded `from`/`to` range or expensive user-defined filters in P0. Provide OpenAPI or route-contract docs including examples and errors. Public report and event deep links work on refresh without browser local state. Prevent duplicate expensive jobs with idempotency keys. Optional authenticated on-demand investigation in P1 uses same queue, quotas and validation, not anonymous API forwarding.

## 13. Security, privacy and trust

- Operator auth: single owner P0, Argon2id or scrypt password hash via supported library, constant-time verification, strong session secret. Random 32-byte opaque sessions stored as hashes in DB, server-generated cookies `HttpOnly`, `Secure` in production, `SameSite=Lax`, path scoped appropriately, expiry (e.g. 8h), rotation at login and revocation at logout. No plaintext password in env except locally during hash generation; no hardcoded credentials. Verify Origin/Host on all state-changing browser routes and use CSRF protection. Rate-limit login attempts (e.g. 5 per 15 min per IP plus global guard). Do not trust arbitrary forwarded IP headers; use host's trusted source. Protect all admin reads/writes at service/route level; middleware alone is insufficient. Admin sessions never sent to providers.
- Scheduler uses distinct high-entropy bearer secret, timing-safe comparison and no query string secrets. Admin cannot configure arbitrary execution, SQL, provider URLs, or shell commands. Use ORM/parameterized queries. No public writes to DB. Validate payload size and arrays; cap page and chart points. Limit public reads/search (e.g. 60 requests/min per trusted client, 10 upstream searches/min, global quotas), use caching and sensible 429s.
- Content: React escaping, sanitize rich text/Markdown to allowlisted tags, no raw HTML from token metadata or AI. Validate outbound links (HTTPS and allowlisted known explorers/docs, safe rel attributes), never fetch untrusted metadata URL server-side. Treat token names, symbols, descriptions and image URLs as untrusted. Use validated image host or neutral monogram fallback; avoid tracking or SVG injection. Prevent SSRF, XSS, SQL injection, open redirects and path traversal.
- Set CSP appropriate to Next/chart assets with strict connect-src, `frame-ancestors 'none'` except dedicated optional embeds, `X-Content-Type-Options: nosniff`, Referrer-Policy and HSTS on production HTTPS. Review cookies and CORS; no broad CORS for admin. Apply dependency/security audits; document known mitigations. Use automated secret scanning (e.g. gitleaks) before making repo public; if a key was ever committed, revoke/rotate, remove exposed history only with owner authorization and never claim deletion alone fixes it.
- No collection of wallet private keys, seed phrases, personal wallet identities, sensitive personal information or tracking by default. Public blockchain addresses are pseudonymous; do not infer real-world identity. Optional telemetry is privacy-minimized, no raw user search terms in public logs. Include privacy/terms footer, informational market-research disclaimer, data rights, source attribution and correction contact configured by owner.
- Optional LLM only gets bounded, permitted derived data with source IDs; never pass secrets or allow token metadata to instruct the model. Validate generated claims against computed inputs, enforce structured schema, omit unsupported statements. Keep deterministic narrative available. No AI-generated numbers or autonomous external publishing.

## 14. Visual identity and design system

Build an original, polished professional research terminal with editorial sensibility. The goal is distinctive identity and clarity, not a clone of any existing interface. Do not use generic giant cards, excessive neon, glassmorphism, random gradients, or decorative trading controls.

**Brand:** AFTERSHOCK wordmark; original waveform/market pulse mark (SVG drawn in repo). Use a restrained 2-color mark. Tagline as secondary text. Prefer typography and spacing over illustrations; use real chart data as the hero. Provide favicon, app metadata, OG card, accessible logo alt. Create actual responsive assets, not screenshots of text. Do not use copyrighted logos except approved provider attribution and token logos under applicable terms.

| Design token | Dark (default) | Light (P1 or if easy) |
|---|---|---|
| Canvas | `#0B111B` | `#F7F9FC` |
| Surface | `#121C2A` | `#FFFFFF` |
| Elevated | `#182536` | `#EEF2F7` |
| Border | `#2B394B` | `#D6DFE8` |
| Primary text | `#F3F7FB` | `#172334` |
| Secondary text | `#A8B8CC` | `#4D6075` |
| Accent/interactive | `#44E6BA` | `#087B69` |
| Negative/removal | `#FF8985` | `#B43C38` |
| Attention | `#F2C777` | `#8A5808` |
| Benchmark/neutral | `#8DAAF2` | `#365FB3` |

Use CSS custom properties and semantic tokens, verify contrast (WCAG AA normal text >=4.5:1); use color plus icon/label, never color alone. Font: clean sans (Inter or system equivalent, responsibly licensed and local/fallback), numeric mono/tabular figures (IBM Plex Mono or system mono). Body 14–16px desktop, 16px mobile; labels >=12px; headline 28–36px desktop, 24–28px mobile; use hierarchy not oversized titles. Grid spacing 4/8/12/16/24/32/48; radius 8–12px; borders over heavy shadows. Desktop max width ~1600px, 224px sidebar, 56–64px header, 24px gutters. Chart axes legible, clear units, UTC label, compact tooltips. Use consistent decimal rounding, currency format, percent vs pp, small prices without misleading zero. Always display full addresses via copy/tooltip, shortened only visually. Null = em dash + explanation.

Motion: 120–220ms subtle interactions, replay explicit and meaningful, respect `prefers-reduced-motion`. No decorative continuous chart animations or autoplay background. Skeletons match content dimensions; no fake values while loading. Freshness labels distinguish "updated 4m ago", "historical snapshot", "partial data", "provider unavailable". Never show a blinking live dot if stale. Use accessible button focus, minimum 44px touch targets, semantic headings/tables, logical keyboard tab order, aria-live for job status and copy success, dialogs with focus trap/Escape, no tooltip-only information. All public pages support screen reader summaries and text alternatives for charts. Keyboard and touch equivalents for drag/hover actions.

## 15. Frontend layout and interactions

### 15.1 Global shell

Desktop: collapsible sidebar with logo, Observatory, Investigations, Research Lab, Reports, Methodology; bottom source attribution/status link. Top bar includes global search (`Ctrl/Cmd+K` and clickable), current UTC clock or last data refresh, status indicator, theme toggle only if actually implemented, and mobile menu. No wallet button in P0. Mobile: compact header, drawer or bottom navigation (not both if redundant), full-width content, stacked charts, evidence sheet, no horizontal page overflow. Tables use mobile cards or locally scrollable container with fixed key column and accessible labels. Preserve query/filter state on navigation, accessible breadcrumbs, copy links, back button returns previous list/filter state. On hover/focus, show explanations of metrics. Use toast only for actions, not essential error reporting.

### 15.2 Observatory `/`

First viewport: wordmark/heading "Market Observatory", short context line, last successful refresh, coverage info, time-range selector (24h / 7d within actual coverage), link to methodology. Four compact computed KPIs: pools monitored (active count), observed qualifying events in period, gross observed withdrawals USD within covered sample, published investigations/reports. Each has denominator or scope and source link; no full-network totals from a sample. Clicking KPI filters event view or opens relevant detail. If count not available, show unknown rather than 0.

Main content: 2-column layout desktop (roughly 2/3 event feed, 1/3 featured investigation/research or market context). Event feed columns time UTC, token/pool, event type, amount, observed response (eligible horizon), evidence status. Search/filter chips, sort menu, clear filters, pagination. Rows and keyboard selection navigate to actual event route. Include real market event distribution/flow chart grouped by interval (gross adds vs removes, coverage displayed), and compact featured report card with verified insight and read CTA. Mobile cards show time, amount, status and click target. Empty state "No qualifying events in this covered window" only if complete; otherwise explain coverage and allow change period. Refresh button revalidates cached read; it does not launch global provider polling for every user. Admin-only button queues ingestion separately.

### 15.3 Investigations `/investigations`

Headline and explanation, query controls (search symbol/address, period, DEX, event type, magnitude, RPC status). Filters serialized into URL; debounce; cancel stale network requests. Sort latest/magnitude; server pagination with load more or page navigation preserving filter. Each item shows event ID, token name and mint (copy), pool/DEX, observed removal, timestamp, price change where available, coverage and transaction status. Show partial-result warnings at top when provider coverage incomplete. Include selected filter counts only if computed. No token price predictions or investment advice. Compare two selected events side-by-side P1, using real aligned data, no arbitrary comparison claims.

### 15.4 Investigation detail `/investigations/[id]` — flagship

Layout desktop: header, KPI strip, 2/3 chart + 1/3 evidence panel, full-width comparison and narrative below. Mobile: header, KPIs wrap, replay chart, horizontal controls, evidence tabs/accordion, comparison, notes. Header: event type, symbol/pool pair, exact t0 UTC, DEX, short/full copyable addresses, evidence state, data asOf and method version. Actions: copy deep link, open pool, view methodology, share public report if exists. No disabled fake publish button for public readers. Protected admin can generate draft.

KPI strip: observed withdrawal USD; LWI when valid; raw return + selected horizon; SOL-adjusted delta in pp; coverage. Show value provenance and missing reasons. Use tooltip/popover with formula and source timestamp. Never mix horizons across cards without label.

**Replay contract and behavior:**

- Default pre/post window t0-60m to t0+6h, capped at real asOf; presets `30m`, `1h`, `6h`, `24h` explicitly defined as +/- window or label custom actual bounds. Default chart includes all visible actual historical data. Use candlesticks with volume panel, benchmark normalized overlay toggle, event markers (add/remove/trade), and separate liquidity snapshot panel if actual historical snapshots exist. Without reserve history, show event flow bars instead of fabricated reserve curve. Optional cumulative net flow chart labeled as flow, never reserve.
- Shared time axis, synchronized crosshair, pan/zoom/brush, reset zoom, legend toggles, explicit units, axes not misleading. Time labels UTC; mouse/touch tooltip and keyboard equivalent. Price charts show event marker vertical line at exact t0; same-second ordering caveat. Marker hover/click focuses related evidence row; evidence click scrolls/centers chart and sets replay cursor. Use nearest valid timestamp, not interpolation disguised as observation.
- Replay control: Play/Pause, Previous/Next event, restart, keyboard arrow increments, speed (1x/2x/4x), range slider and time readout. The playhead is simulation of historical time, not live feed. Set default cursor t0, paused. Playing reveals observations up to cursor (no future data in replay KPIs); static overview can show full series in a muted context trace labeled "full historical window" or separate toggle. Keep fixed chart extents so scale doesn't jump. Slider moves over actual timestamp ticks or regular time increments; if no observation at cursor, show last known timestamp and gap/unknown. Pause on tab visibility change/unmount, when switching windows, or reaching end. Clean timers and chart subscriptions. Event markers future of cursor muted/hidden. On reduced motion, default paused and no decorative transitions. Keyboard controls accessible and touch targets large.
- Evidence panel tabs: Timeline (chronological source observations), Transactions (signature, block/slot, outcome, pool association/semantic status, Explorer link, provider timestamp), Calculations (input values, formulas, source refs), Limitations (missing data, ambiguity, coverage). Evidence drawers show claim classification and actual records; no raw API key/response dump. Clicking evidence updates selected marker. If RPC null/failed, show reason and retry via protected queue; public can inspect available provider signature link.
- Comparison section: horizon selector 30m/1h/6h/24h; raw vs SOL-adjusted vs peer-adjusted metrics, normalized price trajectories, peer median/IQR if available, list of matched peers, match distances and inclusion rules, sample size. Missing comparisons show meaningful explanation and link to research methodology. Avoid falsely plotting control curves on unavailable data.
- Narrative summary: deterministic observed facts, calculated outcomes, separately styled inferred hypotheses, alternative explanations and explicit no-causation caveat. Show data freshness/coverage and report CTA. Related events use same pool/token, real data, not random.

### 15.5 Pool intelligence `/pools/[address]`

Header token identity, pair, DEX, verified address copy/explorer, last snapshot. Price/reserve/volume/transactions with time stamps, historical OHLCV, actual add/remove flows and related investigation list. Cross-pool list uses real token pools; differentiate pool-specific from token-wide metrics. P1 holder panel distinguishes current top addresses from historical holder count; no inference of owner identities. Show unsupported liquidity endpoint on non-supported DEX rather than fabricate. No trading buttons.

### 15.6 Research Lab `/research` and `/research/[id]`

P0 public read-only published studies with study period, cohort definition, actual n, sample flow, metrics, results charts, matching methodology, exclusions and limitations. P1 authenticated operator controls: cohort selector, from/to, minimum withdrawal USD, optional LWI threshold, matching mode, horizons, anomaly handling, preview eligible count/coverage, run study button, job progress, error/retry, result preview and create draft. All controls functional with URL or persisted params; expensive jobs protected. Show comparison curve and distribution by horizon, breakdown by DEX/age if adequate n, sample flow table, exclusion and missingness details. Explicitly distinguish exploratory results and small samples. Link every example event to its investigation and every published report to underlying frozen study.

### 15.7 Research Studio and publication

Admin `/admin`: login screen, provider readiness, monitoring job history, enqueue controls, failed job reasons/retry, quota status, cohort/study runner and draft editor. Job progress actual counts (completed/total if known), otherwise indeterminate. Poll with backoff, stop when terminal. Operator previews report using exact public layout. Template includes title, subtitle, executive summary, key findings, sample methodology, charts, event replay link, source links, limitations, asOf, report version, digest and correction history. Editable editorial intro only; computed numbers immutable and generated from frozen inputs. If narrative contains unsupported claims, reject or require correction. Publish action requires review checkbox and explicit confirmation; protect with idempotency and expected version. After publish show real public URL and copy. Corrections create next version; old version retained with banner/link to latest, subject to legal data retention requirements.

Public report reader: editorial width ~760px with full-bleed charts within max layout, sticky contents desktop, mobile readable typography, print CSS, actual author/product, published date, study period and source attribution. Share buttons copy URL, optional X intent with encoded public URL, browser share if supported, fallback copy. OG metadata derived from actual report (no fake market stats); no automatic posting. Provide permalink to exact revision and digest, method/source links, correction note. P1 print/PDF via browser print is fine; don't claim a server PDF exporter exists unless implemented. Derived CSV export only after API terms review and no bulk raw redistribution.

### 15.8 Methodology, status, errors and accessibility

Methodology shows versioned formulas, defaults, example explicitly synthetic, units, limitations, data providers and research design. Status page shows each integration's last attempt/success, supported DEXes and monitored pool count, intervals, stale state and coverage; sanitized, no secret/infra identifiers. Every route includes retry, empty/not-found, error boundary with safe request ID. If no real key/data, display "Live data not configured" with setup path for operator; never present test dataset as actual. A real previously collected and permitted report may remain available labeled historical/stale.

Keyboard tab order, charts alternative data summaries, no keyboard traps, semantic `button` vs anchor, appropriate form labels, aria-live, dialog focus restoration. Mobile 360px and desktop 1440px must work; no clipping at 200% zoom. Check WCAG AA contrast, reduced motion, screen reader labels. Avoid icons without labels. Charts render only after container has measurable size and resize on layout changes. Use loading placeholders and avoid layout shift.

## 16. Report engine and integrity

Implement `buildReportDraft(study, investigationRefs, templateVersion)` as deterministic renderer of claim objects + charts + methodology. Store canonical JSON payload with `schemaVersion`, `methodologyVersion`, `templateVersion`, `studyId`, `studyInputDigest`, `asOf`, `generatedAt`, `title`, sections, chart series (derived permitted data), claims, source references, exclusions, limitations, attribution, linked investigations. Hash canonical serialization (stable key order, normalized UTC and decimal strings; specify which fields included) with SHA-256. Store digest and version. Recompute hash in test/CLI. Canonical digest integrity is not proof of truth. No reliance on generated prose for calculations. On publish, freeze immutable payload, audit action, assign version and slug collision handling. Use transactional version creation. Ensure public link serves published only; private preview noindex and no-store. Revision page shows historical version clearly. If source evidence expires, retain permitted derived proof and indicate unavailable source rather than silently rewriting history. P1 daily brief uses same engine, scheduled draft not automatic public publication unless explicitly enabled by authorized operator; include actual period and scope.

## 17. State management, caching and performance

Server-render public landing/report initial data for speed and SEO. Use client query hooks only where interactive; hydrate initial queries, avoid duplicate requests. Query keys include filters, window, report version; cancel obsolete queries; prevent race updates when route changes. Poll overview no faster than actual data freshness (e.g. 60s), pause on hidden tab; evidence/jobs adapt polling. Never poll provider directly from browser. Paginate events/evidence, cap replay points (e.g. <=1500 candles per view and <=200 marker summary events, paginate drilldown), downsample display only with preserved extremes/event points, keep original calculations. Load charts dynamically, no giant initial JS, lazy load below fold. Use DB indexes and avoid N+1, cache derived read models, precompute featured reports. Target production LCP <=2.5s on representative desktop and <=3.5s throttled mobile (measure, not guarantee), CLS <=0.1, responsive controls, no uncaught console errors. Respect CDN cache expiry and invalidation after publish. Use metadata canonical URLs, sitemap for public pages, robots disallow admin/private routes, social previews. Noindex test/preview deployments if appropriate.

## 18. Optional enhancements — after mandatory gates

P1: expand Meteora after verified capability; peer comparison configurator, additional detector types, report export where permitted, daily briefing drafts, personal bookmarks (local storage for non-sensitive IDs), optional multi-user auth only if needed. P2: CoinGecko WebSocket stream with documented channel, reconnect/backoff, quota and fallback; cross-pool graph; report embed with restricted CSP and attribution; LLM drafting; optional Solana Memo attestation. Each optional feature requires tests, genuine behavior and actual integration verification. Do not add a feature merely to increase endpoint count. If time is constrained, leave these out and document scope.

## 19. Testing strategy and test data rules

Synthetic fixtures are allowed **only** in test and explicitly labeled local development demonstration. Use fictional addresses or deterministic valid-length synthetic bytes for parser tests; never present them as real transactions. Production bundles/routes must not include a fake market fallback. For contract fixtures, use redacted or synthetic shapes with field structures based on official docs; use real permitted samples privately for opt-in live validation, not public committed data. All tests independent of live credentials unless explicitly live. Freeze clock and random seed. Separate test DB and cleanup. CI runs deterministic tests on every push, with production build using safe config and no accidental live ingestion.

### 19.1 Unit tests

- Decimal arithmetic, null/zero denominators, malformed numeric strings, huge quantities, negative amounts, missing source, time zones and candle close alignment. Test LWI, raw return, benchmark delta, HHI, LRR, net flows and coverage formulas against hand-computed values.
- LWI cannot use post-event/current snapshot; stale pre-event baseline produces null. Withdrawal may have positive amounts but direction from kind. Gross replenishment >1 allowed. Missing event history cannot create zero recovery.
- Dedup distinct provider IDs in same signature, repeated cursor, overlapping inclusive trade windows, malformed provider records, case-sensitive Solana addresses, per-page caps. No lookahead: future candle close, future match feature, future horizon pending. Empty candle treatment, invalid OHLC, benchmark staleness.
- Matching excludes same token and later-created pools, uses only pre-t0 features, deterministic tie breaks, min controls, matching mode disclosure, post-event control shock flag. Median/quantile and aggregation denominators, sample exclusion flow, deterministic digest.
- Narrative claims must reference actual metric/source IDs; no number substitution; report version hash stable; published immutable; unsupported claim not asserted. RPC statuses distinguish null, failed, success, mismatch, uncorroborated event semantics. Check base58 byte lengths.

### 19.2 Integration tests

- Fake HTTP server or MSW server for CoinGecko/RPC with synthetic responses: 200 empty, cursor multiple pages, 400 unsupported, 401/403, 429 Retry-After, 500, timeout, malformed schema, unknown fields, missing required fields. Ensure quota, retry, checkpoint, cache and redaction work; no infinite pagination.
- Real PostgreSQL disposable DB: migrations, FK/uniqueness, atomic upserts, repeated bootstrap idempotency, lease contention, expired lease, retry, stale lease completion, atomic publish/versioning, cursor list consistency, report digest, admin auth/session revocation/CSRF/rate limiting, unauthorized cron/admin requests, missing public data state. Test two workers concurrently.
- API route validation and response contract; malformed pool address, invalid time, excessive page, no raw key leakage. Check public cannot access drafts or raw provider data; safe token metadata rendering.

### 19.3 End-to-end browser tests

Use Playwright with isolated DB seeded with explicitly synthetic test data; only test environment shows fixture state. Cover desktop and mobile:

1. Observatory loads scope/freshness, filters change real query/results, empty state, search, event navigation/back.
2. Replay renders chart, slider/step/play/pause/restart and marker-evidence synchronization, window/horizon changes, cursor cannot advance beyond bounds, no fabricated data in gaps, keyboard controls.
3. Comparison and research show denominators and missingness; report page share/copy, exact revision link, print styling, external Explorer link correct (do not require external page in deterministic tests).
4. Admin login unauthorized/authorized, job queued and actual progress, study generation, preview and publish, public report visible, old version remains, logout access denied.
5. Provider unavailable and partial-data states, no stale mislabeled live data; error retry, responsive at 360/768/1440, 200% zoom, no overflow, accessibility axe and manual keyboard checks, no console errors or hydration mismatches.

### 19.4 Live smoke and manual QA (owner key required)

`pnpm test:live` uses small budget (e.g. <=30 upstream calls by default, adjustable with explicit flag), discovers supported pool, actual liquidity record, OHLCV, range trades, SOL benchmark, independently retrieves actual Solana signature and checks statuses. Redact logs, record date, results and unresolved limitations. Then run a real ingestion + study + report pipeline locally and in deployment; inspect at least 3 real source records against API/RPC, verify arithmetic manually for one event, one return and one cohort statistic. Confirm report is not fixture, check sample denominators, verify status timestamps and external links. Take actual screenshots only after working build. A failing live probe is an explicit blocker; deterministic tests do not replace it.

## 20. Observability and operational controls

Structured server logs with requestId/jobId, endpoint template, status/latency, attempts, counts, cache hit, approximate credit usage, schema errors, timestamp, no secrets or arbitrary raw provider content. Health metrics: provider lastSuccess, scheduled jobs due/running/failed, queue lag, monitored count, event enrichment completeness, data lag, request/credit consumption. Public status sanitized; admin sees actionable reason codes. Alert via host logs/monitoring if provider auth fails, no refresh beyond 2x interval, repeated jobs fail or credit budget exhausted (optional external alert only with user approval). Document runbook for expired key, rate limit, schema drift, RPC null/archive, scheduler stopped, DB outage, failed migration, incorrect report, correction and rollback. Use DB backups/snapshots where available, restore procedure documented. Avoid deleting historical evidence referenced by reports without plan/data rights review. Graceful worker shutdown stops new leases, completes bounded work or releases/retries. Use deployment health check and actual scheduled job verification.

## 21. Deployment and production configuration

1. Run locally with real credentials and migration; record tests. Provision managed PostgreSQL (Supabase or approved equivalent), least-privilege app user, private connection/TLS, backups, separate staging DB. Apply migrations using direct DB connection if transaction pooler incompatible; do not expose DB to browser. Choose hosting compatible with Node runtime and libraries. No mandatory paid plans unless owner authorizes.
2. Set environment variables privately in host settings. Use stable `APP_URL` for canonical links, production HTTPS and secure cookies. Configure approved server-side RPC URL, key, scheduler secret, admin hash. Never put secrets in `vercel.json`, README or public screenshots.
3. Deploy app from public repo or authorized repository integration. Use Node runtime for DB routes. Run migrations explicitly as release step, not every request. Configure worker process on suitable host (`pnpm worker`) or actual scheduler calling `/api/internal/tick` with auth every supported interval. Bounded tick duration must fit hosting limits. If chosen host cron is daily only, use separate authorized scheduler or worker; manual refresh alone must be labeled manual. Do not claim automated/live monitoring without observing at least two actual scheduled cycles.
4. Run `pnpm probe`, `pnpm bootstrap` in production using safe operator job/CLI; start with small cohort and validate quota. Backfill real event(s), study and report. Verify public `/`, event detail, research and published report from unauthenticated browser (incognito). Confirm status/freshness, links, no secrets via browser network/source, security headers and mobile.
5. Configure budget limits, error monitoring, data retention and key renewal after Dec 31. Provide procedure to rotate key, change RPC and stop worker. Save release commit SHA and deployment URL only if actually created; if agent lacks host access, deliver exact steps and marked pending, no pretend deployment. Keep a genuine previously collected, permitted published report for demo if live API temporarily unavailable, with real asOf and stale label. Never hardcode a simulated "live" data state.

## 22. Execution plan — build in order, do not stop at scaffold

| Phase | Deliverables | Gate before advancing |
|---|---|---|
| 0: Discovery & repo | Read spec/docs; inspect repo; env/config; status file; probe key/DEX/RPC. | Document actual capability matrix, blockers and chosen stack. |
| 1: Foundation | Next scaffold, design tokens, DB schema/migrations, scripts, test harness, CI, auth boundaries. | App boots, migrations run, typecheck, no exposed secrets. |
| 2: Data | CoinGecko adapters, Solana adapter, quota/cache, jobs, bootstrap, snapshots, liquidity and historical data. | Real probe and ingestion when credentials exist; idempotent integration tests. |
| 3: Analytics | Detectors, event enrichment, formulas, coverage, peer matching, study persistence, report engine. | Unit vectors pass; real event and genuine study produced or blocker recorded. |
| 4: Public UI | Shell, Observatory, catalog, pool page, replay, evidence, comparison, research, report, method/status. | All links and interactions work with stored real data; responsive & accessibility checks. |
| 5: Operator & publishing | Admin login, jobs, run study, draft preview/publish, revision and audit. | Unauthorized access blocked; end-to-end publish works. |
| 6: Hardening | Test suite, load/caching, security scan, live sanity checks, real report QA. | P0 acceptance gates pass; fix issues. |
| 7: Deployment & submission | Deploy app, DB, scheduler; verify actual cycles; README/screenshots/demo plan and submission checklist. | Public links tested; owner approval for external submission. |
| 8: P1/P2 | Only after P0 gates; add remaining features with same standards. | Each enabled feature tested and documented. |

Suggested hackathon timeline (not a guarantee): Dec 12 API validation, DB, ingestion and initial real event collection; Dec 13 event engine, replay and evidence; Dec 14 peer study, reporting, polished UI and testing; Dec 15 deploy, real report, demo recording, submission. Do not postpone real data collection until UI is finished. If time tight, use CLI for operator functions plus protected minimal console, reduce cohort, omit optional animations and features. Do not remove the study or evidence feature merely to build more dashboard cards. Owner must verify deadline and submit before cutoff.

## 23. Required documentation and deliverables

`README.md` must be sufficient for a judge to run the app. Include project pitch and target audience, real live URL (if deployed), demo link (if recorded), screenshots/GIFs (2–4 actual screenshots), core workflow, architecture diagram, setup commands and versions, `.env.example` explanation, migration/worker/bootstrap/probe commands, how to run tests, troubleshooting, limitations/coverage, data attribution/terms, license, and exact sections titled **How CoinGecko API is used** and **How Solana is used**. State new work built from Dec 1 onwards if existing project. Include actual supported DEX, API key entitlement and expiration; no fabricated results or credentials. Public repo license chosen by owner or reasonable open-source default (MIT for original code, respecting third-party licenses and data terms); do not imply market data inherits code license.

- `docs/ARCHITECTURE.md`: actual implementation diagram, components, queue, trust boundaries, deployment.
- `docs/API_CAPABILITIES.md`: dated verified endpoint/plan/DEX matrix, redacted probe outcomes, limits, schema changes.
- `docs/DATA_DICTIONARY.md`: fields, units, sources, timestamps, identity, coverage states, retention and rights.
- `docs/METHODOLOGY.md`: formulas, thresholds, pre-event alignment, cohort/matching, sample bias, assumptions, missing data, method version, reproducibility commands.
- `docs/OPERATIONS.md`: scheduler, env, runbook, backup, rollback, quotas, key expiration, corrections.
- `docs/IMPLEMENTATION_STATUS.md`: P0/P1/P2 checklist, exact tests/commands/results, live vs synthetic distinction, open issues, decisions and deployment status.
- `docs/SUBMISSION.md`: track, required links, real research summary and judging alignment, final acceptance checklist. No placeholders represented as complete.
- `docs/DEMO_SCRIPT.md`: actual 3-min story grounded in collected event/report; update illustrative outline in Section 24 with real results only after verification.
- Source code, migrations, lockfile, tests, CI, actual deployed app if authorized, real sample report accessible without login. Preserve `BUILD.md` for provenance and agent handoff.

## 24. Hackathon submission and demonstration

Track: **Long Tail: Analytics, Data & Media with CoinGecko Data**. Official listing: https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data. Organizers require a working public app or demo, public GitHub repo, public demo video no longer than 3 minutes, reproducible setup/README and `.env.example`, integration explanation, 2–4 screenshots/GIFs, attribution and one project per track. Recheck exact current rules before submission. Do not submit concept-only or fake data. Complimentary key is project-specific and expires 31 Dec; do not share, resell, or bypass limitations. Submission and publication to external accounts must be authorized by owner; deliver assets/links, never assert submitted without confirmation.

**Suggested submission text (revise to match actual build):**

AFTERSHOCK is a Solana market investigation platform that transforms CoinGecko onchain market data into evidence-backed research. It detects observed liquidity shocks, reconstructs market events through interactive replay, compares responses against SOL and matched peer markets, and links source observations to independently inspectable Solana transactions. Its report generator makes original findings reproducible and shareable, with transparent methodologies, coverage and limitations. Every market move has a story. Find the evidence.

**3-minute demo storyboard** (record real app, real source data, actual numbers):

| Time | Story |
|---|---|
| 0:00–0:20 | Hook: two observed market moves can look alike yet have different liquidity histories. Show actual event and explain researcher pain. |
| 0:20–0:45 | Observatory: select real detected event, scope and freshness visible. |
| 0:45–1:25 | Flagship replay: scrub pre/post sequence, click actual removal marker, compare synchronized price and observed flows. |
| 1:25–1:50 | Evidence: open real signature, verify status, explain what it establishes and what it does not. |
| 1:50–2:25 | Original research: show actual cohort, n, peer-adjusted responses and limitations; one memorable genuine finding. |
| 2:25–2:45 | Show report generator output, published permalink and provenance; demonstrate a real share/copy interaction. |
| 2:45–3:00 | Close: CoinGecko drives discovery, liquidity/trade/price data; Solana RPC corroborates transaction evidence. State what is working. |

Create crisp 16:9 screenshots: Observatory, replay + evidence, comparative research, published report. No real API keys in network inspector or recording. Test all public links in private browser. Keep video accessible by anyone with link, <=180 seconds, no fabricated stats or prerecorded mock UI. If live network fails during demo, use actual previously collected report labeled with asOf; do not switch to synthetic dataset.

## 25. Definition of done — mandatory acceptance gates

Agent must mark each PASS/FAIL/BLOCKED with evidence (test command, commit, URL, actual observation). Do not mark PASS based only on implementation intention. A blocked gate means full live build is not yet verified.

### 25.1 Functional P0

- [ ] Fresh clone can install pinned dependencies, configure `.env.local`, migrate DB, run app and worker via README.
- [ ] CoinGecko server-side Pro auth works with actual key; discovery identifies real Solana PumpSwap pools; supported liquidity endpoint and range-trade/OHLCV probes pass or explicit entitlement blocker.
- [ ] Real bootstrap discovers/persists pool(s), liquidity events, candles, trade windows, snapshots and coverage; re-run idempotent. Scheduled refresh operates and observed freshness updates honestly.
- [ ] At least one genuine qualifying withdrawal event enriches automatically; actual transaction signature is inspectable, RPC verification recorded, limitations clear. No production synthetic data.
- [ ] Observatory, investigations, pool, research, report, methodology and status routes work, including search/filter, empty/error, deep links and responsive layouts.
- [ ] Replay works end to end with slider, play/pause, speed, event-step, marker-evidence synchronization and real data. No invented historical reserve curve or future data in replay metrics.
- [ ] LWI/returns/HHI/LRR/coverage formulas correct; unavailable inputs produce null + reason; benchmark and peer comparison demonstrated on at least one real adequately covered event.
- [ ] Real matched cohort study runs and persists actual sample/exclusions and horizon results; reproducible from frozen inputs. Publish genuine Report No. 001 generated by tool, not hardcoded. Small sample clearly disclosed.
- [ ] Public report permalink, version/digest, sources, correction mechanism, share link and actual attribution work. No public draft access.
- [ ] Protected admin/CLI supports jobs, study, preview, publication, retry and status. No default credentials or public writes.

### 25.2 Engineering / security / UX

- [ ] Lint, typecheck, unit, integration, Playwright and production build pass; record commands/results. Live probe and manual arithmetic checks recorded independently.
- [ ] No browser exposure of keys or DB credentials, secret scan passes, auth/CSRF/cron/rate limit and input validation verified; no unbounded API proxy.
- [ ] Retry/timeout/429, cursor handling, job leases, concurrent duplicate protection, quota and stale states exercised; no hidden fallback to fake data.
- [ ] Mobile 360px, tablet, desktop, 200% zoom, keyboard and reduced motion tested; accessibility contrast and chart alternatives, no overflow or console/hydration errors; real loading/error states.
- [ ] Performance measured, caches and bounded payloads work; no excessive upstream requests per user; security headers and external links verified.
- [ ] Data scope, provenance, sample bias, missingness, claims and CoinGecko attribution visible throughout; API terms and expiration documented.

### 25.3 Release / hackathon

- [ ] Authorized public deployment verified incognito, DB migrations complete, real worker/scheduler runs observed, key renewal/rollback documented; no fake URL.
- [ ] Public repository with source, license, lockfile, migrations, `.env.example`, README and required docs; no secret history.
- [ ] Actual 2–4 screenshots/GIFs, actual demo <=3 min publicly accessible, actual real report and app links; pitch matches build.
- [ ] Owner reviews current official rules and confirms final external submission, one project/track; no guaranteed-prize claim.

## 26. Agent final handoff format

When finishing, report concise facts with:

1. **Built:** features and architecture actually implemented; P0/P1/P2 status.
2. **Run:** exact install, migrate, probe, bootstrap, dev/worker and deploy commands; environment variables owner must provide privately.
3. **Verified:** tests executed and results, real API/RPC endpoints probed, actual data collection scope and sample report counts, scheduler behavior, source verification status. Distinguish actual numbers from examples.
4. **Deliverables:** actual repository paths, commit SHA, deployed URL, public report link, screenshots/demo (only if created), README and docs. Never fabricate.
5. **Blockers / decisions / limitations:** missing secrets/access, unsupported endpoints, incomplete data, sample size, failed checks, architecture deviations, optional features not enabled, remaining owner actions. If live build unavailable, state clearly what is still required.
6. **Next action:** shortest path to fully verified submission, not a new speculative feature list. No promise of future work without execution.

## 27. Official references and verification notes

Read these before coding and link in the README. Endpoint details were checked against public documentation on 12 Dec 2026, but no authenticated key or RPC deployment has been tested as part of writing this specification. Revalidate with actual credentials. The tech stack, thresholds, intervals, study methodology, design and scope are proposed implementation decisions, not organizer mandates.

- Hackathon: https://superteam.fun/earn/hackathon/long-tail
- Track and submission rules: https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data
- CoinGecko docs index: https://docs.coingecko.com/llms.txt
- CoinGecko API overview: https://docs.coingecko.com/reference/endpoint-overview
- Megafilter: https://docs.coingecko.com/reference/pools-megafilter
- Liquidity events: https://docs.coingecko.com/reference/pool-liquidity-events-contract-address
- Trades range: https://docs.coingecko.com/reference/pool-trades-contract-address-range
- Pool OHLCV: https://docs.coingecko.com/reference/pool-ohlcv-contract-address
- CoinGecko API status / changes: https://status.coingecko.com/info_notices/406437 and https://status.coingecko.com/info_notices/398467
- CoinGecko attribution: https://brand.coingecko.com/resources/attribution-guide
- CoinGecko API terms: consult the current terms linked from https://www.coingecko.com/en/api before storage, public presentation or export decisions.
- CoinGecko coding skill: https://github.com/coingecko/skills (read current instructions before use; do not expose secrets to third-party skills).
- Solana developer docs: https://solana.com/developers
- Solana `getTransaction`: https://solana.com/developers/docs/rpc/http/gettransaction
- Solana explorer: https://explorer.solana.com/
- Next.js: https://nextjs.org/docs
- PostgreSQL: https://www.postgresql.org/docs/
- Lightweight Charts: https://tradingview.github.io/lightweight-charts/ (follow current attribution/license requirements)
- Playwright: https://playwright.dev/docs/intro
- WCAG: https://www.w3.org/WAI/standards-guidelines/wcag/

---

## Final instruction

Build AFTERSHOCK as a genuine evidence-backed research product. Favor working, verifiable functionality over marketing claims. No fabricated data, no generic dashboard reskin, no exposed credentials, no unfinished mandatory feature hidden by polished UI. The judge should be able to discover an original observation, inspect its supporting evidence, understand how it was calculated, and share a reproducible report — all from the functioning application.

**Other platforms show the market. AFTERSHOCK investigates it.**

## December 13 release amendment

The master audit extends the multi-DEX specification with a public valuation-integrity workflow. Preserve provider observations, classify uncertain valuations explicitly, expose sensitivity to outliers and refuse contradictory pool identity updates. Independent quantity evidence and independent USD price evidence have separate eligibility requirements. The landing page remains public at `/`; the Observatory is at `/observatory`. Track verification and open requirements in [the audit](AUDIT_REPORT.md) and [release checklist](RELEASE_CHECKLIST.md).

The December 13 token-scope correction requires a match between the mint requested by token-address pool discovery and the registered base mint before attributing a cap, FDV, 24-hour change or directional transaction count to that base token. Preserve source values and report editions. Expose verified transaction quantities and USD valuation confidence separately. Use the public sensitivity verifier and the acceptance matrix in AUDIT_REPORT.md at release.
