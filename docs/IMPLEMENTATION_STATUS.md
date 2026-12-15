# Implementation status
15 December 2026. The workspace started empty on 12 December; BUILD.md preserves the supplied specification.

## Final evidence and presentation pass · 15 December

A read-only production check at 19:37 UTC counted 1,686 stored direct removals and 1,615 direct adds. The current evidence corpus contained **zero** removal/add pairs with the same base mint in different pools, even without a time or amount limit. The migration view therefore has no candidate and must not claim a verified cross-protocol transfer. This is a limit of the observed sample, not a claim that migrations never occur on Solana.

A read-only Solana scan found one successful finalized Raydium CLMM `decrease_liquidity_v2` instruction on the discovered CASH / USDT pool. Its receipt lists the pool, the instruction program matches the verified account owner, and both vault balances decreased in raw units. The pool reader now exposes that sampled instruction, decoder version, vault deltas and transaction link, and the capability registry reports available decoded instruction evidence for that pool. A PostgreSQL integration test rejects a decoded row with a mismatched program. Commit `5fd465e` deployed READY as `dpl_DofGSEVcErw6m6U2uTZge6qPFpfV`. Formatting, lint, typecheck, 58 unit tests, 35 PostgreSQL integration tests, the local and hosted production builds and six browser workflows passed. Anonymous desktop and 390px production reads returned HTTP 200, the instruction and Explorer link, no page errors or horizontal overflow, and zero automated WCAG A/AA violations. This is one positive adapter observation, not full Raydium event coverage, USD valuation or migration proof. See the [capability record](API_CAPABILITIES.md).

The DEX Intelligence comparison now labels CoinGecko reserve marks as provider reported, marks sample shares accordingly, and links directly to the data-integrity screens beside the table. This matters because a large Raydium CLMM observation can dominate the monitored sample; the published long-tail brief quantifies its one-pool sensitivity. Commit `51aa44f` deployed READY as `dpl_Gc8TsCve39mjjk6pfxNkyTFuRpMy`. The release passed formatting, lint, typecheck, build and six browser workflows. Anonymous 1600px and 390px DEX checks returned HTTP 200, an operable integrity link, zero page errors or horizontal overflow and zero automated WCAG A/AA violations. The four judge screenshots have been refreshed from production and labeled as dated captures.

A separate TENEO lifecycle edition now records three observed pools on Meteora DBC, Meteora DAMM v2 and PumpSwap. Its seven PumpSwap direct events have seven successful finalized Solana receipts containing the pool account; independent instruction decoding identified matching deposit or withdrawal direction for each. Three original CoinGecko source records resolve. The reviewed [public edition](https://after--shock.vercel.app/reports/market/b97c1572-cd2e-4254-bbd8-29986031a2ac) freezes seven event records and no comparable recent reserve observations. It makes no graduation, migration or current reserve claim. The result digest reproduced before publication. Anonymous desktop and phone checks returned HTTP 200, all seven transaction links and receipt labels, no page errors or overflow and zero automated WCAG A/AA violations.

The TENEO reader now says reserve concentration is unavailable when the recent reserve sample is empty and uses the singular venue label where appropriate. Commit `1e8f411` deployed READY as `dpl_8fMZSBSsKitNkRRfkuSB2FKLaNn2`. Anonymous 1440px and 390px checks confirmed the corrected wording, HTTP 200, zero page errors and no horizontal overflow. The keyless `node scripts/judge.mjs --lifecycle-cross` command passed from a fresh GitHub clone with Node 24 and no installed dependencies or credentials.

## Token lifecycle research edition · 15 December

Research Studio now has a `token-lifecycle/1` edition for a canonical mint. It freezes registered base/quote pool relationships, source-dated pool creation times, recent reserve observations, CoinGecko direct events, original source IDs and Solana signatures, then computes an observed multi-venue timeline and coverage. It refuses incomplete samples above 100 pools or 150 events. It does not infer launchpad graduation or migration from temporal order. The reviewed [ORDYNALS publication](https://after--shock.vercel.app/reports/market/110edcf6-fc28-4952-8cd4-ca72e1390e7e) records ten distinct pools across four venue identifiers, 37 provider-classified events and two comparable recent reserve observations. No event had a stored finalized RPC pool association, which the publication discloses. A private PostgreSQL 18 backup completed before additive migration 017; the migration ran twice without changing six prior studies, four publications or their digest. The new draft reproduced its SHA-256 digest before reviewed publication. Commit `3e32644` is READY on Vercel deployment `dpl_32wCCqAFrkVBgZuUyRdFzcg1p1Vg`. The release passed 58 unit tests, 35 PostgreSQL integration tests, six browser workflows, formatting, lint, typecheck and local/hosted production builds. Anonymous desktop and 390px publication checks returned HTTP 200, 37 transaction links, zero page errors, zero horizontal overflow and zero automated WCAG A/AA violations. `node scripts/judge.mjs --lifecycle` passed against the public edition without credentials; full frozen-input replay requires the research database.

## Shared cross-DEX comparison cutoff · 15 December

The Observatory and DEX Intelligence previously summed each active pool's latest reserve even when captures differed in time. The read model now uses one one-hour cohort anchored to the newest active capture; protocol reserve shares and reporting denominators use that same cohort. Older or undated pools remain visible in coverage counts and cannot contribute stale reserve, volume or directional activity. The reserve-change view keeps only same-pool pairs whose current legs fall in the common window. An isolated PostgreSQL regression verifies that a stale $999,999,999 reserve does not change the aggregate, while a new observed zero remains a valid priced observation. Commit `1603def` is READY on deployment `dpl_FKazdx3oej7fpcCMB1nhs71EbUWg`. Anonymous desktop and 390px Observatory/DEX views returned HTTP 200 without page errors or overflow. The release passed 56 unit, 34 PostgreSQL integration and six browser workflows, plus formatting, lint, typecheck and production build.

The production DEX view made a second issue visible: dozens of directory entries with no monitored pool produced a very long mobile table, and small positive protocol shares rounded to `0%`. The follow-up keeps monitored protocols in the comparison table, exposes other directory entries through a native expandable section, and labels tiny nonzero shares `<0.1%`. The one-hour reserve comparison currently has no eligible same-pool pairs because the 15 December storage incident left a gap between approximately 09:00 and 14:00 UTC; the empty state now says a gap or newly monitored pool can delay comparison. No missing interval is interpolated. Commit `be188be` is READY on `dpl_5zhVBqQsLtVhDXBVxUexMc5dmXxb`. Anonymous 390px and 1440px reads returned HTTP 200, 12 monitored rows and 28 expandable directory links, with no page errors or document overflow. The release passed 56 unit tests, 34 PostgreSQL integration tests, six browser workflows, formatting, lint, typecheck and the production build.

## Token reserve comparability · 15 December

A read-only production audit found a token whose reserve observations ranged from 14:30 UTC on 15 December back to 14 December. The former Token Intelligence page combined those different timestamps in one reserve HHI and pool-share denominator. The revised calculation deduplicates pool addresses, uses Decimal arithmetic and compares only non-null reserve observations within 60 minutes of the latest listed capture. The page labels the observation as recent or historical, shows all registered pool/protocol counts, and marks older, undated and missing reserves without assigning them a share. An empty or zero-reserve comparison leaves HHI unavailable. Unit tests cover stale exclusion, duplicate addresses, zero reserves and missing coverage; PostgreSQL integration checks registered relationship counts.

Commit `7df170b` is READY on Vercel deployment `dpl_9HfbckwJAukYfFBN4oB86WKn1btH`, aliased to the public site. The production CASH profile listed 22 associated pools across four protocols at the verification time. Two reserves were captured in the comparable 14:30 UTC window, 18 older or undated reserves were excluded from the share and HHI, and two were missing. The comparable reserve total was $4.63K and the HHI was 0.518. A much larger $2.66M reserve captured at 06:00 UTC remained visible with an “Outside window” label. Desktop and 390px anonymous reads returned HTTP 200 with no page errors or document overflow. Formatting, lint, typecheck, 56 unit tests, 34 PostgreSQL integration tests, production build and all six browser workflows passed. The first browser run overlapped a Next build and failed on a transient report view; the isolated browser rerun passed.

## Long-tail research brief · 15 December

Migration 016 safely expands the immutable market-study kind constraint. Research Studio can freeze a `market-brief/2` edition from the monitored multi-DEX cohort, compute the largest-pool exclusion and display every observation crossing the existing reserve or turnover screens. The 14:16 UTC production edition froze 40 distinct pools across 12 protocols, with 40 source-record matches and no future captures. Nine pools triggered descriptive flags. Its result digest reproduced before review; the reviewed edition is [public](https://after--shock.vercel.app/reports/market/9ad6a85b-a4bf-4fc1-8e56-128834d9ab57). The original `market-brief/1` draft and the prior published activity edition still reproduce with their original digests. The private pre-migration backup completed, and migration 016 ran twice successfully. Its initial public deployment `dpl_9m6ksqkx1nKaganStPJQJ5tTzrQB` reached READY. Unit, PostgreSQL integration, type, lint, production build and six browser workflow gates passed. Anonymous desktop and 390px report checks returned HTTP 200, displayed the findings and flags, reported no page errors or document overflow, and measured 45px quality rows. The mobile table is horizontally scrollable with a visible cue; the desktop table fits. Tiny nonzero USD values remain distinguishable from zero. The keyless `node scripts/judge.mjs --brief` check reproduced the public digest and published arithmetic. Full frozen-input replay still requires the research database.

A fresh public GitHub clone ran `node scripts/judge.mjs --brief` with Node 24 and no installed dependencies, API key or database, and reproduced Report 001 plus the brief's public result check. The 14:30 UTC production schedule subsequently completed 20 jobs, advanced snapshots to 14:30:23 and liquidity coverage to 14:30:22, left zero due jobs and measured 443,392,000 database bytes. This is a second observed healthy cycle after the storage repair.

## Production storage recovery · 15 December

At 13:45 UTC, the production database occupied 803,659,776 bytes, above the worker's 800 MB hard stop. Every 15-minute schedule since 09:15 UTC had returned `storage_budget` without collecting markets. The latest pool snapshot and complete liquidity cutoff were at about 09:00 UTC. The expiring raw-response archive occupied 431,431,680 physical bytes; 3,491 entries were expired. A routine deletion of only expired archives followed by `VACUUM (ANALYZE)` reduced total database size to 436,690,944 bytes. Source records and unexpired archives were preserved.

The worker's previous hard-stop check ran before its daily cleanup job, creating a storage deadlock. The revised worker performs bounded expired-archive maintenance at a 650 MB soft threshold, then rechecks the 800 MB hard stop. A disposable PostgreSQL regression verifies expired-only deletion, retained unexpired responses and retained provenance. Commits `976cee2` and `f00eb64` are READY on Vercel; the latter makes stale coverage and the storage-stop reason prominent on public System Status. The 14:00 UTC scheduled run completed 138 jobs by 14:02:10, advancing pool snapshots to 14:02 and complete liquidity coverage to 14:00. The database measured 442,220,544 bytes and zero due jobs. The public status page showed `periodically refreshed`; public status and readiness returned HTTP 200. The specific storage-deadlock recovery is verified.

## Earlier production verification · 13 December

Commit `69b2745085302f8d3392f5854f30f9ebc7a37bb0` is READY on Vercel deployment `dpl_8PHMDo716VRM8k4EyZvqEKdnDfdu` and aliased to [after--shock.vercel.app](https://after--shock.vercel.app). This release makes the horizontally scrollable data tables keyboard focusable and replaces duplicated README claims with dated research evidence and a judge verification command. All six browser workflows passed after the change, including a 360px report-table focus and WCAG A/AA scan. The live production sweep then scanned 15 routes at 360px and 1440px: **30 route/viewport cases, zero automated WCAG A/AA violations**. The deployed Git SHA matched the committed SHA. This is automated coverage; assistive-technology and native zoom checks remain manual work.

The [live system status](https://after--shock.vercel.app/status) is the source for current queue, monitoring freshness and API usage. Counts in the historical checkpoints below are dated measurements, not current operating totals.

### Maturation backlog and budget · 13 December, 12:45 UTC

Production had 531 due `mature` enrichment jobs, 34 due trade jobs and 31 due peer-history jobs. The preceding 24-hour sample of 266 completed enrichments averaged 6.30 CoinGecko requests each. Four recent scheduled invocations finished successfully but processed only seven or eight monitoring jobs per run because the 6,500/day setting had crossed its 80% reserve threshold. The authenticated Analyst usage record showed 488,391 of 500,000 monthly credits remaining. The production daily application ceiling was raised to 12,000 while retaining the 180,000 monthly ceiling and existing 80%/95% guards. The next release and scheduled cycles must verify that the changed setting actually drains due work without exhausting credits or delaying current monitoring.

At 13:00 UTC, the first run under the raised ceiling processed 48 jobs in 34 seconds and used 100 provider requests. Five enrichment jobs completed; the queue stayed near 530 due maturations because the worker stopped on the per-minute rate boundary. The next worker revision assigns more turns to due enrichment while reserving current monitoring, and waits for a fresh minute only when the existing 170-second invocation window has at least five seconds of headroom. Credits remain transactionally bounded. This pacing change must be checked on a subsequent production schedule before claiming backlog recovery.

### Stale discovery cutoff remediation · 13 December

Read-only production inspection found seven terminal `JOB_FAILED` liquidity jobs with `lo > hi`. Each came from a delayed discovery cutoff after a newer complete liquidity poll had advanced the pool's coverage. All seven pools had complete coverage through or beyond the failed job's cutoff. The scheduler now skips reversed windows, and the worker completes any previously queued reversed window without requesting CoinGecko or writing false coverage. Public status classifies the retained historical rows as obsolete cutoffs. An isolated PostgreSQL regression exercises the scheduler guard, worker guard and status classification. The failure records are preserved for audit. Commit `007c7118fcd13932b0f8bfc08ecec994cfdb44e5` is READY on `dpl_ATeUqdDxyMs2DA6N5YkuEFjGeF1j`; the public status page returned HTTP 200 with the corrected label and readiness returned HTTP 200.
## Release gates

### Current scope checklist

`Verified` means the named, limited capability is implemented, connected to real data and checked. `Partial` means the wider requested scope still lacks evidence. The requirement-level evidence is in [the release audit](../AUDIT_REPORT.md).

| Priority | Requirement | Status and boundary |
| --- | --- | --- |
| P0 | Solana-wide multi-DEX discovery | Verified for the rotating CoinGecko directory sample; not an ecosystem census. |
| P0 | Unified normalization and provenance | Verified in source records, pool/mint identities and additive migrations. |
| P0 | Dynamic protocol capability registry | Verified for observed pool and protocol coverage. |
| P0 | Multi-DEX Observatory | Verified for monitored markets with freshness and denominator labels. |
| P0 | Token-to-pool relationships | Verified by canonical mint with source and RPC account checks. |
| P0 | Deep forensics for supported CoinGecko protocols | Verified for PumpSwap and Meteora DAMM v2; missing historical windows remain explicit. |
| P0 | Market Event Replay | Verified on recorded events, synchronized multi-pool series and transaction links. |
| P0 | Solana transaction evidence | Verified finalized receipts and supported instruction/vault comparisons; USD valuation is separate. |
| P0 | Cross-DEX market comparisons | Verified 40-pool activity edition; the resilience edition has zero eligible matched cross-DEX pairs. |
| P0 | Evidence-backed Research Studio | Verified for operator-reviewed immutable shock, activity, fragmentation, resilience, long-tail brief and token lifecycle editions. Arbitrary public method configuration and evidence-dependent migration/propagation templates remain restricted. |
| P0 | Genuine published research | Verified original shock, activity, resilience, brief and lifecycle editions with reproducible inputs and limits. |
| P0 | Functional production deployment | Verified Vercel alias, PostgreSQL migrations, scheduler and public readiness. |
| P1 | Liquidity flow visualization and migration intelligence | Partial: observed flow and candidates exist; verified transfer trails are missing. |
| P1 | Multi-pool replay | Verified for stored synchronized series and URL-persistent selectors. |
| P1 | Token lifecycle | Verified for a published, source-dated observed multi-venue pool/event timeline; complete launchpad and first-ever activity remain unverified. |
| P1 | DEX resilience | Partial: method and edition work; current data have no comparable cross-DEX matched pairs. |
| P1 | Additional verified adapters | Partial: broader market adapters exist; one live Raydium CLMM withdrawal instruction decoded with pool/program/vault checks, but full protocol event coverage is unverified. |
| P2 | Propagation, extended graphs, automated publication and onchain registration | Deferred until evidence and release capacity permit. |

### Release verification

| Gate | Current evidence |
| --- | --- |
| Install and run | Anonymous clean clone, pinned Node/pnpm, PostgreSQL 16, migrations, authenticated probe, bootstrap, worker, publication and reproduction verified. See the public-clone record below. |
| Market coverage | Dynamic CoinGecko directory, dedicated direct events on two protocols, seven-day hourly candles and mint-aware stored evidence. The production scheduler runs every 15 minutes; current freshness and backlog are shown on the live status page. |
| Market investigation and publication | Public Report 001 preserves a real shock study. The second immutable edition covers 40 pools across 11 protocols. Replay, RPC evidence, peer comparisons, corrections and digest verification have executable checks. |
| Submission materials | Live application, public Git, original research, four product screenshots and a narrated walkthrough are accessible. All external filing and video upload belong to the entrant. |
| Hosted CI | GitHub reported an account billing lock. Local unit, PostgreSQL integration, browser, type, lint and build checks run independently. |
| Optional coverage | Program-specific event decoding has live positive checks for PumpSwap, DAMM v2 and one sampled Raydium CLMM withdrawal. A candidate migration requires both event legs. Full launchpad histories, verified transfer-path migrations, advanced propagation and onchain report registration have no release claim. |

The entries below preserve dated development checkpoints.

## Foundation and first collection
Migrations applied twice to a private PostgreSQL 16 database. The first attempt caught a reserved SQL identifier before any migration was applied. Corrected and reran successfully. TypeScript check passed. The live Analyst probe and private bootstrap succeeded. The first cohort persisted 120 discovered pools, 40 monitored distinct base mints, 90 liquidity observations and 61 qualifying removals across 37 pools. All 40 initial liquidity jobs completed. Counts describe this snapshot only. Enrichment and publication gates are still open.

## Analytical pipeline
All 61 initial events now have five persisted horizon records. A separate live smoke run passed: 8 liquidity observations, 300 range trades, 10 OHLCV bars, 12 benchmark points and a successful finalized transaction with the pool address present. At 30 minutes, 14 of the initial 61 events have a usable matched return before selecting the primary event per token. Missing historical reserve and control outcomes remain visible. The first report requires frozen study generation and review.

## Publication and first deployment
Reviewed three actual provider records against the stored provider ID, kind, signature, timestamp and amount. All three had a successful finalized RPC transaction and matched pool account. Independently recomputing the ALM / SOL five-minute return from the stored closes yielded +0.715116%. The frozen cohort retained 37 tokens from 61 events, with 24 valid five-minute peer comparisons. An independent ordered-median calculation returned −0.657808 pp. The draft input and stored digest matched. Operator sign-in, exact preview, source inspection and explicit reviewed publication produced revision 1.
- Public origin: https://after--shock.vercel.app (two hyphens).
- Published revision: https://after--shock.vercel.app/reports/anatomy-of-a-liquidity-shock-cbd279457a/1
- Hosted PostgreSQL: Neon Free through Vercel Marketplace. Vercel team verified Hobby. First transactional restore to the empty database preserved 120 pools, 61 investigations and 1 report revision.
- Vercel Schedules beta accepted one static POST schedule at 15-minute intervals with 15-minute jitter. Hosting uses a 15-minute snapshot target because of Hobby limits. First production readiness, status and report requests returned HTTP 200. Automatic cycle observation is a separate release gate.
- 11 deterministic analytics/schema/RPC tests and 7 PostgreSQL/provider integration scenarios passed on the first complete test run. Browser and regression tests are ongoing.

## Browser and security gate
The browser suite found an SVG title hydration mismatch and horizontal overflow in the ledger and zoomed top bar. Fixed title serialization, scoped the accessible table label and added container-aware layout. A rebuilt production app passed all three browser scenarios, covering search, filter, replay, clipboard, operator correction, CSRF denial, invalid requests, 360/768/1440px viewports, 200% zoom and WCAG A/AA automated checks. PostgreSQL and synthetic upstream regression tests passed independently. Production dependency audit reported zero known vulnerabilities. Gitleaks scanned the then-current Git history with redaction and reported zero findings.

## Multi-DEX amendment audit and release tracker

The original event, pool, trade, RPC and frozen research records can be retained. Discovery selected a single provider name, removed additional pools sharing a base mint, and scheduled liquidity calls indiscriminately. Observatory, filter, status and research detail had fixed protocol labels. Public copy, fixtures, probe and study scope require corresponding updates.

- P0 in progress · dynamic directory, independently probed event access, multi-pool cohorts, normalized market and capability views, protocol comparison, hosted migration and production validation.
- P0 baseline verified · reviewed immutable Report 001, prior replay, RPC and comparison workflows. Recheck after migration.
- P1 pending verification · cross-pool replay, lifecycle, flow and migration investigation, program identification and resilience.
- P2 pending · propagation, advanced decoders and registration. Never infer migration from reserve USD changes alone.

### Ecosystem foundation release
Live local and hosted discovery both persisted 217 pools and selected 40 across 12 DEXes. The hosted validation retrieved actual direct-event records and matched RPC evidence for both documented protocols. Additive migrations retain historical cohorts and Report 001. New read models power protocol reserve shares, token profiles, observed liquidity flows, candidate migration pairs, pool coverage states, and the market filters. The first post-migration test run passed 13 unit and 7 PostgreSQL integration tests. Hosted browser and scheduler checks are still in progress.

## Public-clone and research checks · 12 December
A brand-new unauthenticated clone used Node 24.15.0, the pinned pnpm, a separate native PostgreSQL 16 cluster and the README commands. Live probe initially found zero trades in a quiet current window. The corrected verifier inspected a closed interval with real OHLCV volume within a hard call cap; it found three trades and matched a finalized transaction. Bootstrap collected 192 pools, selected 50, and discovery sampled 13 DEXes. The worker enriched 26 actual qualifying withdrawals. Ten retained observations were frozen, reproduced and published in the independent test installation. Local readiness and revision requests returned 200. Docker Compose syntax is provided; the Docker daemon was unavailable here.

Current comparison release passed 14 unit tests, 8 PostgreSQL integration tests, type checking, lint, a production build and three Playwright scenarios. The new PostgreSQL scenario exercises partial DEX failure, shared-mint pool deduplication, eligible denominators, unsupported direct events and frozen market editions. Hosted scheduler history showed successful automatic runs at 15:15, 15:30 and 15:45 UTC. GitHub Actions did not start its runner because GitHub returned an account billing lock. Local tests remain available without buying a service.

## Pool coverage and readability · 12 December

Production initially had seven-day candles on 60 of 581 discovered pools and 13 of 40 active pools. Seven-day hourly market collection has now returned prices for all 40 active pools at the audited cutoff. The pool record uses hourly candles, event-window candles or actual timestamped quotes according to availability. Its capability panel distinguishes queue work, absent provider observations, and prerequisites for conditional investigations. Market data gets dedicated worker turns during withdrawal backlogs. The interface now uses locally bundled variable Inter, responsive type sizes and wrapping evidence labels.

### Production evidence at 21:06 UTC

All 40 pools in the active cohort had an hourly price series, a stored trade coverage window and a non-null holder count for their base mint after the targeted collection. These are per-pool observations in a rotating cohort. Discovered pools outside it can have less coverage. The Raydium CLMM SOL / USDC record showed six available capabilities, an unsupported direct liquidity endpoint, no associated event transaction, no matching migration pair and no qualifying study event. Its price table displayed real closes with source IDs. A separate transaction or study can become eligible as new evidence arrives.

Release d50613f passed lint, TypeScript, formatting, 15 unit checks, nine PostgreSQL integration checks, a production build and four Playwright scenarios. Anonymous production readiness and video requests returned HTTP 200. The judge verifier reproduced the published median and report digest. All-history Gitleaks and the production dependency audit passed. A production Observatory navigation recorded 1.02 s desktop LCP and 1.42 s on a 390 px viewport with 100 ms network latency, 1.6 Mbps downstream and 4× CPU slowdown. Both observations recorded CLS below 0.001. These are individual lab measurements.

An anonymous production browser then opened 16 routes at 360 px, 768 px, 1440 px and 1440 px at 200% page zoom. All 64 checks returned HTTP 200 with rendered CoinGecko attribution, no document overflow, no overlapping siblings in the checked headers and summaries, and no page exceptions. The mobile Liquidity Flows event selector and tablet Observatory period selector both passed after layout corrections.

## Queue and resilience audit · evening of 12 December

The status investigation found 93 terminal HTTP 400 jobs on protocols outside the documented direct-event scope, concentrated between 11:30 and 12:01 UTC. An observed 519 pending updates belonged to separate withdrawals in a single pool over 16 minutes and 25 seconds. The scheduler recorded 73 attempted tasks on the 21:15 UTC invocation. New telemetry gives overdue counts and age per class, recent successful and failed attempts, and cumulative terminal history. The worker retains each request and shares eligible historical reads.

The new 30-minute resilience study engine captured a production draft containing 91 qualifying withdrawals, 58 distinct base mints and 15 SOL-adjusted observations across PumpSwap and Meteora DAMM v2. Independent SQL reproduced the group counts and available median. No cross-DEX pair met all matching criteria. The edition explicitly withholds the protocol contrast. One Meteora DLMM Pro pool also returned actual direct events and a finalized pool-account match during an independent spot check. Its DEX is outside the documented direct-event list and is excluded from this study.

## Public entry and typography · 12 December

The home page introduces AFTERSHOCK with the real ALM / SOL withdrawal, stored five-minute candles, sampled market coverage and links to published studies. The dashboard has a dedicated `/observatory` URL. Existing period and DEX bookmarks on the root route retain their filters. Landing and dashboard access are public.

The landing page uses the same locally hosted Inter face as the workspace. The headline reaches 36 px on desktop and 30 px on phones, with 16 px introduction text and 15 px body text at the default browser setting. Dashboard page titles reach 30 px, report titles 32.25 px and dashboard metric values 26.25 px. Playwright checked the public route at 320, 390, 768 and 1440 px, plus 200% page zoom, keyboard navigation, automated accessibility and transitions to the dashboard and immutable report.

The independently checked 58-mint resilience edition is [public](https://after--shock.vercel.app/reports/market/c6d89626-b9d0-4d79-874b-d6dfbce7dc77). Its production publication and anonymous reader were both verified.

## Master technical audit · 13 December

Reproduced the UOF valuation from an authenticated provider response and checked the two raw vault transfers in finalized slot 480644354. Migration 014 adds valuation screening and a pool identity conflict ledger. New reader workflows distinguish reported, screened and independently validated event USD. The frozen reserve supplement quantifies the largest pool’s contribution. The implementation and independently measured release status are recorded in [the audit](../AUDIT_REPORT.md).

The December 13 follow-up independently decoded five Raydium CLMM pool accounts, ten vaults and their mint metadata. Validation exposed quote-scoped market-cap attribution in historical token-pools snapshots. Migration 015 preserves the originals and scopes base-token fields in present and historical read models. The UOF reader now compares exact signed vault quantities, cross-pool replay follows the playhead and zoom, and a public verifier recomputes the reserve sensitivity result. The restored upgrade, real observations, query plans, responsive tests and remaining research limitations are recorded in the [release audit](../AUDIT_REPORT.md).

Cross-pool replay now provides a keyboard-accessible observation table using the same selected series, playhead cutoff and visible interval as the graph. The browser regression additionally changes the comparison metric and selected pool, refreshes the deep link, and changes the replay window to verify that those selections persist.

Protocol summaries expose independent reporting denominators for reserve, volume and directional activity. Their latest-capture timestamp is restricted to monitored pools, and they identify monitored snapshots over an hour old. The added database regression distinguishes an observed zero reserve from absent volume and trade counts.
