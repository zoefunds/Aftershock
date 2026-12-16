# AFTERSHOCK

**Every market move has a story. Find the evidence.**

**The investigative intelligence layer for Solana.** AFTERSHOCK connects CoinGecko market observations to Solana transactions and reproducible research. Its market directory spans multiple protocols. Deep liquidity forensics follows protocols for which the direct event endpoint has been verified.

The desktop workspace groups its ten core research routes under a collapsible Workspace heading and eight supporting pages under a collapsible Reference heading. The full sidebar also collapses to an icon rail; that choice persists locally. Its links scroll independently on shorter desktop screens so the collapse control stays visible. Tablet and phone widths use an accessible menu with the same working groups. Shared pagination keeps page position separate from the previous and next controls, including on narrow screens. The interface uses a locally bundled Inter variable font, consistent type scale and tabular numbers for data. The Solana scope badge is an interface symbol rather than a claim of official branding.

## Judge walkthrough · start here

Start at the [public landing page](https://after--shock.vercel.app). Choose **Open dashboard** to enter the Observatory or **Replay a real event** to inspect the featured case. Both routes are public.

First-time readers can follow the [four-step investigation guide](https://after--shock.vercel.app/guide). The [help page](https://after--shock.vercel.app/help) connects common coverage and valuation questions to live status, methodology and evidence, and links to the public issue tracker. Public research needs no account or wallet; the protected operator sign-in is for collection and editorial actions.

The [Research Studio](https://after--shock.vercel.app/studio) offers public working analyses from the latest stored cohort. They display the observation window, missing data and sources. Reviewed editions remain separately available at permanent report URLs; publication requires operator review.

In [Event Replay](https://after--shock.vercel.app/event-replay), selecting an investigation opens synchronized pool, reserve and transaction evidence. The cross-pool price view includes a per-pool measured-response readout through the playhead, with CoinGecko candle source IDs, close times, raw return and SOL-adjusted percentage-point response where aligned observations exist. Missing or stale closes are labelled, and the readout makes no causal claim.
On narrow screens, the synchronized chart scrolls within its panel at a readable width; the rest of the page remains within the viewport. Pool legend labels wrap, and large metric values use a smaller responsive size so digits remain legible.
Mobile market, protocol and token cards keep descriptive metadata at 12px or larger, with longer identifiers wrapping within their card.
While a route loads, a workspace skeleton preserves the page structure. Unexpected route failures show a recovery view with a retry action and direct links to live system status and help; server error details are not exposed in the public message.

## Production release · 16 December 2026

The current code release is live at [after--shock.vercel.app](https://after--shock.vercel.app). The public repository is [zoefunds/Aftershock](https://github.com/zoefunds/Aftershock). At the 12:30 UTC release check, the optimized build, TypeScript, ESLint, formatting, 65 unit tests, 47 isolated PostgreSQL integration tests, 29 browser workflows and all five public report verifiers passed. A production browser sweep found no HTTP or document-overflow failures across 18 top-level routes at 320px and 1440px. Production readiness returned HTTP 200, while anonymous operator jobs and cron requests returned 401. A redacted scan of 196 Git commits found no secrets, and the production dependency audit found no known vulnerabilities.

The live status snapshot reported 40 monitored pools with fresh snapshots, 38 complete and two partial trade windows, and 16 of 16 eligible direct-event pools with recent liquidity coverage. Both CoinGecko and Solana RPC health were `ok`. These are dated monitored-sample observations, not a Solana-wide census or a guarantee of future provider availability. The current [status page](https://after--shock.vercel.app/status) has newer counts and freshness. Verified cross-protocol migrations, a matched cross-DEX resilience ranking, complete token origin history and propagation claims remain unavailable where transaction trails or comparable histories are insufficient. The release exposes those limits instead of inventing results. The entrant handles the accepted-host demo video and official submission; this repository and deployment do not constitute a submission receipt.

The [System Status](https://after--shock.vercel.app/status) page reports how many finalized Solana receipts have actually been inspected for token-account balance changes. It also separates the event receipt pairs eligible for future scheduling from jobs currently ready to run; these counts have different denominators. Receipt checks use bounded batches shared between recent investigated cases and older unchecked events. Uninspected receipts have unknown balance evidence, and account changes alone do not prove a migration.

[Research updates](https://after--shock.vercel.app/updates) is a public, database-backed feed of recent qualifying investigations and reviewed publications. Its URL filters switch between the two streams. Readers can filter to unread items, mark shown items read, or open an item to mark it read; read state stays in the current browser. It is not a personalized push notification service; each entry links to its evidence or immutable report.

Investigation headlines with a flagged CoinGecko USD valuation say that the valuation is flagged instead of presenting the reported amount as verified. The investigation reader still shows the original reported value, the screen result, reasons and source record for audit.

The Observatory defaults to screened USD aggregates and flow bars, excluding observations flagged by the documented valuation rules. Its selector can show all provider-reported values or only independently validated values. The recent-event ledger remains visible with explicit flagged-value labels so readers can investigate excluded observations. On phones, each investigation shows its withdrawal, 30-minute response and onchain receipt state in a single card; the desktop view uses a table.

The [Markets directory](https://after--shock.vercel.app/markets) filters discovered pools by protocol, mint or address, reserve, market cap, age, monitoring and large price movement. Results are ordered consistently and paginated at 100 pools per server page; the page reveals 20 records at a time, shows the visible count, and keeps next and previous links tied to the selected filters. Phones use cards with the same reserve, volume, price-change, cap/FDV, coverage and capture fields as the desktop table. A missing valuation is excluded from a minimum-value filter rather than treated as zero.

Protocol and token search stay visible above results. The other five market filters open in **More filters**; direct links with advanced filters applied open that section automatically and preserve their values. Apply filters submits the current form to a shareable URL, and Reset returns to the unfiltered directory.

[DEX Intelligence](https://after--shock.vercel.app/dex) compares reserve shares, 24-hour trading activity and one-hour same-pool reserve changes across monitored CoinGecko protocols. Phone cards keep the reported reserve, sample share, activity, reporting denominators and historical comparison visible together; desktop readers retain detailed tables. USD reserve changes can reflect price moves and are never labeled deposits or withdrawals. Protocol names lead to filtered market records.

The [Event Replay selector](https://after--shock.vercel.app/event-replay) searches recorded investigations by pool or mint, time window, DEX, magnitude and transaction status. It supports latest or withdrawal-size order and cursor-based navigation through 20 events per page. Opening a case leads to its synchronized replay, related pools and source-linked Solana transaction evidence. The RPC tab displays the receipt's token-balance check state and, when available, the largest 20 exact per-account raw balance changes with mint, owner, decimals, decoder version and Explorer account links. A net balance change does not identify an individual transfer or its purpose.

Liquidity Flows shows the twelve most recent direct events first, with a working control to reveal more of the bounded 75-record ledger. At phone widths it presents each event as a readable card; wider screens retain the keyboard-scrollable table. Flagged USD values are labeled in both views and link onward to the Data Integrity sample.

The cross-pool migration screen labels timing and amount matches as candidates. A strong candidate requires both direct-event transactions to have successful finalized receipts associated with their respective pools, in addition to the matching nonblank actor, time and quantity tests. Blank or missing actors never count as a wallet match. Each candidate exposes both CoinGecko source IDs, exact transaction links and the two receipt states. Finalized Solana RPC token-balance metadata is stored as signed raw per-account deltas when both sides of a balance are present. When both candidate receipts show a comparable gain and loss for the same mint and owner-controlled token account, the screen links that account as additional evidence. This net change does not prove an uninterrupted transfer path, so no candidate is labeled a verified migration without that trail. An empty screen means no qualifying pair was observed in the selected window.

Token Intelligence also compares source-scoped CoinGecko USD price marks for the same base mint across protocols. It requires two venue IDs, dated captures within 15 minutes and at least $10,000 reported reserve per included pool, then shows the highest-to-lowest relative difference, both source records and missingness. This is a descriptive comparison of observed marks, not a tradable quote. Tokens without comparable evidence show the exact threshold rather than a zero difference.

The token profile initially renders 25 of its up to 250 listed pool rows and reveals further real rows in 25-row steps. The reserve distribution, concentration and price comparison always use the full eligible sample, and the visible-row count states this distinction. This keeps large cross-DEX token profiles navigable on phones without changing their calculations.

The tracked mint directory retains 100-mint server pagination and exact mint-based membership. It initially reveals 20 mints per page, with a working control for more. On phones, each visible row shows the token symbol, short mint, distinct pool count and venue count together rather than hiding coverage in a wide table. Selecting a mint opens its full token profile.

The lifecycle timeline likewise shows the first source-dated milestone and the latest 20 records, then reveals older records in 20-row steps. Its status reports the total source-dated milestones and the hidden count. This presentation does not remove older events from research capture or change the claim that the first observed pool is not the mint's creation time.

The [Reader workspace](https://after--shock.vercel.app/workspace) saves report and investigation links in the current browser. Save and remove controls are functional on the public readers. [Reader settings](https://after--shock.vercel.app/settings) store an optional display label and reduced-motion preference in the same browser. This is a device-local reading list and profile, not a hosted or synced account; clearing browser storage removes it. Privileged operator authentication is separate.

The settings page can clear the local profile, saved links and update read state after a confirmation. It does not alter published research or server records.

[Watch the narrated walkthrough with captions](https://after--shock.vercel.app/demo) · [Read the evidence behind it](docs/DEMO_SCRIPT.md)

The 2:07 recording documents the original ALM/PumpSwap case and its frozen first report. The demo page links onward to the current multi-DEX Observatory, protocol comparison and TENEO cross-protocol edition; the [three-minute live route](docs/DEMO_SCRIPT.md#current-three-minute-live-route) covers that wider scope.

| Step | Open | What to verify |
| --- | --- | --- |
| 1. Discover | [Live Observatory](https://after--shock.vercel.app/observatory) → [DEX Intelligence](https://after--shock.vercel.app/dex) | Compare the monitored sample, reserve USD, 24h volume and capture times. Select a protocol to see its actual pools. |
| 2. Investigate | [ALM / SOL replay](https://after--shock.vercel.app/investigations/e6f7df17-4f9b-4b45-b545-d3bbe78e64ba) | Scrub the historical playhead, select the five-minute horizon, then open the RPC tab and its Solana Explorer transaction. |
| 3. Check the research | [Frozen cohort](https://after--shock.vercel.app/research/d2f7a3c0-0024-42b7-87e1-a9789e6c80ad) → [Report 001, revision 1](https://after--shock.vercel.app/reports/anatomy-of-a-liquidity-shock-cbd279457a/1) | Follow the attrition from 61 withdrawals to 37 tokens and 24 eligible five-minute comparisons. Inspect sources, limitations and the exact revision permalink. |
| 4. Follow a token across venues | [TENEO lifecycle edition](https://after--shock.vercel.app/reports/market/b97c1572-cd2e-4254-bbd8-29986031a2ac) | Inspect three source-dated Meteora and PumpSwap pools. Open the seven-event ledger and its matched finalized transaction links. The edition shows missing recent reserves and makes no migration claim. |

The [cross-DEX resilience edition](https://after--shock.vercel.app/reports/market/c6d89626-b9d0-4d79-874b-d6dfbce7dc77) also illustrates how the analysis handles sparse evidence. It retained 58 distinct base mints from 91 qualifying withdrawals. Zero pairs met the matching criteria, so it publishes the sample and withholds a protocol comparison.

Its matching-input coverage panel shows, per protocol, how many retained events actually have a benchmark-adjusted outcome, prior reserve, complete withdrawal intensity and continuous pre-event price path. This diagnostic is derived from the frozen evidence without changing the edition's published result or digest. The live Research Studio computes the same counts for its changing seven-day window.

**Run the published research check.** With Git and Node 24 installed, these commands work from an empty directory. The check makes three public reads. It verifies the revision SHA-256, checks the frozen study reference, independently recomputes the median from its observed distribution, and checks the linked evidence record and signature.

```sh
git clone https://github.com/zoefunds/Aftershock.git
cd Aftershock
node scripts/judge.mjs
```

Expected result for revision 1: **37 tokens · 24 matched five-minute outcomes · median −0.657808 pp**. It also prints the transaction URL. Readers can inspect the published report at any time. To run your own collection and publishing workflow, follow the local setup below.

The four product screenshots below were captured on 15 December 2026 UTC. Counts and market marks are dated observations; use the linked live pages for current coverage.

![AFTERSHOCK Market Observatory with screened monitored withdrawals](docs/screenshots/observatory.png)

## Published evidence · frozen December 2026 samples

The [15 December ORDYNALS lifecycle edition](https://after--shock.vercel.app/reports/market/110edcf6-fc28-4952-8cd4-ca72e1390e7e) freezes the registered relationships of the canonical mint `BTMoS9bQfNitPpZQkBrLW4Njd4G3GW7ESZyA7cxnETCH`: ten distinct pools across four CoinGecko venue identifiers and 37 direct liquidity records (23 adds, 14 removals) on Meteora DAMM v2. The first *observed pool creation timestamp* is 14 December 2026 at 13:10:08 UTC. Only two pools had comparable recent reserve snapshots at the edition cutoff; eight did not. None of the 37 event signatures had a stored finalized RPC pool association in this edition. The report therefore links the provider records and Solana Explorer transactions but makes no transaction-decoded graduation or migration claim. The frozen method `token-lifecycle/1`, source IDs, full event ledger, coverage and SHA-256 digests are inspectable in the reader. Run `node scripts/judge.mjs --lifecycle` from a clean clone to verify the public digest, event/source counts and reserve arithmetic without credentials. This public check verifies internal consistency; full frozen-input replay requires the research database and `pnpm market:study verify 110edcf6-fc28-4952-8cd4-ca72e1390e7e`. [Method](docs/METHODOLOGY.md)

The [TENEO cross-protocol lifecycle edition](https://after--shock.vercel.app/reports/market/b97c1572-cd2e-4254-bbd8-29986031a2ac) follows one mint across three recorded pools on Meteora DBC, Meteora DAMM v2 and PumpSwap. Seven CoinGecko direct events on PumpSwap have seven stored successful finalized Solana receipts containing that pool. Independent instruction decoding found deposit or withdrawal directions consistent with all seven provider actions. No pool has a comparable recent reserve at the edition cutoff, and neither the pool timeline nor the receipts establishes a migration between venues. Run `node scripts/judge.mjs --lifecycle-cross` to check the public edition digest, pool and event evidence counts, matched-receipt flags and explicit missing reserve values. Full frozen-input replay requires the research database and `pnpm market:study verify b97c1572-cd2e-4254-bbd8-29986031a2ac`.

The [15 December long-tail market intelligence brief](https://after--shock.vercel.app/reports/market/9ad6a85b-a4bf-4fc1-8e56-128834d9ab57) freezes 40 monitored pools across 12 protocols. Nine pools cross documented data-quality screens; none are silently removed from reported-value totals. One Raydium CLMM pool accounts for 41.49% of sampled reported reserve. Removing that single pool changes Raydium CLMM’s share from 85.81% to 75.74%. This is a sensitivity result for the monitored sample, not a valuation audit or a Solana-wide liquidity estimate. The report exposes pool-level flags, source records, capture times, both denominators and SHA-256 digests. Run `node scripts/judge.mjs --brief` from a clean clone to verify the public result digest, source-reference coverage, denominator arithmetic, one-pool sensitivity and the nine published quality flags without credentials. That public check verifies internal consistency; full replay from frozen pool inputs requires the research database and `pnpm market:study verify 9ad6a85b-a4bf-4fc1-8e56-128834d9ab57`. [Method](docs/METHODOLOGY.md)

The [published market activity study](https://after--shock.vercel.app/reports/market/3d080f69-0c54-49bd-8f26-6f4d90a79226) compares 40 pools across 11 protocols at a frozen cutoff. Raydium CLMM accounted for 98.18% of the sample’s reported USD reserves and 9.96% of its trailing volume. A single large provider reserve mark drives the difference. The report includes the pool-level inputs, inclusion criteria, independent verification digest and limits on interpretation.

Open the [CASH / USDC event replay](https://after--shock.vercel.app/investigations/3b7dc52d-15a5-4342-885f-267f828212b6) and toggle its aligned pools to inspect the timing on Meteora and Orca. The [SOL / USDC pool record](https://after--shock.vercel.app/pools/3ucNos4NbumPLZNWztqGHNFFgkHeRMBQAVemeeomsUxv) shows seven days of available hourly USD closes and the basis for each coverage label. A queued label corresponds to a collection job. A migration needs linked event legs and a matched study needs a qualifying withdrawal with usable comparison pools.

Token Intelligence uses the case-sensitive mint address as identity. Its pool reserve concentration compares only distinct pools with reserve snapshots captured within 60 minutes of the latest listed observation; older, undated and missing values remain visible without a share. The page shows whether that observation is recent or historical. Pool reserve includes both assets and is not the token's own liquidity. The display is capped at 250 pools while the discovered-pool and protocol counts cover all registered relationships.

The [mint directory](https://after--shock.vercel.app/tokens) searches full mint addresses or observed symbols and paginates base and quote membership at 100 mints per page. Page links keep the search query. Symbols are discovery labels; the mint address remains the canonical identity.

The [Published Reports archive](https://after--shock.vercel.app/reports) also finds frozen lifecycle editions by their canonical mint or observed token label, alongside title search. Edition cards show that label as an observation and retain a shortened mint; the permanent edition exposes the full address and frozen evidence. Labels do not replace mint identity.

Each token profile now places provider-dated pool creations beside the latest collected CoinGecko direct liquidity additions and removals. Milestones link to a qualifying investigation when one exists, or to the exact Solana transaction. A receipt is labeled associated only when the successful stored receipt includes the pool account. The timeline discloses its 150-creation and 60-event bounds and does not claim mint creation, launchpad origin or complete historical coverage.

The Observatory and DEX Intelligence aggregate a shared one-hour cohort ending at the latest active pool capture. Their reported reserve and activity denominators count only monitored pools in that window; older and undated pools remain in the active-pool count and appear as coverage gaps. Protocol shares use the same cutoff across venues. The historical reserve-change table pairs each included pool with an observation 60–90 minutes earlier. USD reserve changes can reflect price movement rather than deposits or withdrawals.

Prospective discovery takes one pool from each sampled DEX, then reserves up to eight slots per verified direct-event venue before filling the 40-pool cap round-robin. This builds pre-event evidence for future investigations. Each cohort stores its exact order and selected membership. The forensic quota intentionally changes the monitored sample, so protocol shares describe that sample only. Earlier immutable research editions keep their original cohort and method.

DEX Intelligence lists monitored venues first. Expand **Other discovered protocols** to inspect CoinGecko directory entries outside the current monitoring cohort. The one-hour reserve-change table can be empty after a collection gap even when current reserves are available; it does not interpolate missing snapshots.

[Liquidity Flows](https://after--shock.vercel.app/flows) compares stored CoinGecko direct deposits and withdrawals by verified protocol, with a working toggle between event counts and screened provider-reported USD. Flagged values are excluded from USD bars, while missing values remain unavailable. The comparison spans all stored events in the selected window; the detailed ledger shows up to 75 recent records. Filter links open a bounded Data Integrity observation sample. Collection gaps can undercount activity, and gross events are neither net pool liquidity nor transfers between protocols. Selecting another protocol explains that direct-event history is unsupported there. The cross-pool panel requires a same-mint withdrawal and comparable later deposit before it shows even an inferred candidate; a verified migration would require a traced transaction trail. A raw USD reserve change is not treated as a deposit or withdrawal.

## First publication

The first frozen study published on 12 December 2026 contains **120 discovered PumpSwap pools, 40 monitored mints and 61 qualifying withdrawals**. Keeping the earliest event per mint left 37 observations. At five minutes, 24 had at least three valid matched-control returns. The median peer-adjusted difference was **−0.66 percentage points**. At 30 minutes only six retained events had sufficient peer outcomes. Each horizon carries its own denominator.

The [ALM / SOL investigation](https://after--shock.vercel.app/investigations/e6f7df17-4f9b-4b45-b545-d3bbe78e64ba) links its provider observation to a successful finalized transaction containing the pool account. Its five-minute raw return measured +0.715116%. Historical reserve was unavailable. The report records the limitations of retrospective, volume-ranked discovery and observational comparisons.

![Historical replay and RPC evidence for ALM / SOL](docs/screenshots/replay.png)

## How CoinGecko API is used

A server-side Analyst key authenticates to CoinGecko Pro. The Solana DEX directory resolves protocol identities. The collector interleaves volume-ranked pools from each sampled protocol. Token-pool and token-information lookups supply related markets and holder counts where available. Finalized Solana account owners identify specific market programs. The original frozen study used Megafilter on PumpSwap. Batched pool data supplies captured reserves and activity. Cursor-paged liquidity events identify actual removals using the combined USD value of both legs. Selected-mint five-minute OHLCV, trade ranges and SOL/USD benchmark observations supply the research windows. Missing history, capped pages and stale data have explicit states. Every public chart and report cites CoinGecko.

The complimentary key expires on **31 December 2026**. Public pages read stored observations. Opening a known pool with missing hourly history can trigger one bounded, cached CoinGecko request. The provider matrix records actual entitlement probes and sample sizes. [CoinGecko documentation](https://docs.coingecko.com/reference/endpoint-overview) · [Capability record](docs/API_CAPABILITIES.md)

## How Solana is used

AFTERSHOCK decodes case-sensitive addresses and signatures, then queries Solana mainnet using finalized jsonParsed getTransaction with version 1 support. It compares the returned signature, meta outcome and accounts with the provider observation. Pool account presence corroborates context. CoinGecko supplies the liquidity action. For supported instructions, pinned protocol layouts identify deposits and withdrawals and compare signed vault balance changes. The valuation evidence reader displays raw units, decimals and same-mint quantity comparisons. Independent USD valuation requires additional price evidence. Readers can open Solana Explorer without connecting a wallet. [Solana RPC reference](https://solana.com/developers/docs/rpc/http/gettransaction)

The scheduler also queues a bounded set of direct CoinGecko liquidity events that did not become investigations for finalized transaction checks. A successful pool-account match is displayed as receipt association, not proof that a quoted USD amount is independently verified. Unavailable RPC results remain visible as missing evidence and are eligible for a later retry. The public Solana endpoint is the default; operators may set `SOLANA_RPC_URL` to an HTTPS mainnet RPC service for more reliable coverage. The worker sends no transaction and needs no wallet.

The [CASH / USDT Raydium CLMM pool](https://after--shock.vercel.app/pools/FzuKuaUNaHCCYQSVXn9GCH2d1FUFj6HZnTAcQ9QTUgQC) also has one sampled, successful finalized `decrease_liquidity_v2` instruction. Its program matches the verified pool owner, and both token vaults decreased in raw units. The pool page links the [underlying transaction](https://explorer.solana.com/tx/2tSYyCYYfnMhw5t6W2Tg86Vf2irAHp6shAYkAAQJTTQLeUMnX18MRXjuEiepWFpViE4L1CiPWon6934DgCvHzTqs). This is supplemental onchain evidence for one withdrawal instruction. It does not establish a complete Raydium liquidity history, event-time USD valuation or cross-DEX migration. [Capability record](docs/API_CAPABILITIES.md)

The [OMFG / sHYUSD Orca Whirlpool pool](https://after--shock.vercel.app/pools/GQaNVuUXQ65WW3UVY8YEwvf1y7mpb3xKWAWF4arMKGkT) has two sampled, successful finalized `decrease_liquidity` instructions with a verified Whirlpool program owner and matching vault withdrawal directions. The [11 December receipt](https://explorer.solana.com/tx/4nBzsR6mh42JrYZFqNzdJDpZKQpqVyapFo4HCLEyiBe3b5oGC2L7HbjhzzdipYN5tbGDQvLnwrs983MrMJi1LbBd) and [10 December receipt](https://explorer.solana.com/tx/5fpPpzsuo7QVoxoLPoAe9GBMtkoRPEXBtWcte1AztK2dryKXLUHR44aS4BVWxoRHQ7TnPaRbczRgqC2wbKS3Y28p) expose exact raw vault changes. A separate successful version 1 Whirlpool transaction validated RPC parsing and pool association; it was not a decoded liquidity instruction. CoinGecko remains the primary market source. This onchain sample does not establish complete Orca LP history, event-time USD valuation or migration. [Capability record](docs/API_CAPABILITIES.md)

The [TOKE / BERN Raydium CPMM pool](https://after--shock.vercel.app/pools/APHo5fAxsMMsp8huRRyUMgBj9DvTMVCrjW9UQHyjqqCc) exposes one historical `withdraw` instruction from **22 September 2024**. The [finalized receipt](https://explorer.solana.com/tx/dHU6xEkc8MWJAaWBo9HfeaDnabudboo57MFy6jjYCLHPJzpFWSwgtbmnD8SU6MssJPuMVrEbSHzhDTMYWLDuoh8) lists the pool, its program matches the verified CPMM account owner, and both token vault balances decrease. This is a sampled protocol instruction, not a recent shock, a complete CPMM LP history, an event-time USD valuation or a migration.

## Run locally

Start in the cloned repository. Use Node **24.15.0**, pnpm **9.15.9**, and Docker with the Compose plugin or a local PostgreSQL **16+** server. A CoinGecko **Analyst** key provides access to real liquidity events and range trades. Your local database starts empty. Historical research links above point to the hosted database.

```sh
nvm install
nvm use
corepack enable
corepack prepare pnpm@9.15.9 --activate
pnpm install --frozen-lockfile
pnpm setup:local
```

The setup command creates a loopback database URL, separate test URL, independent session and cron secrets, and an operator password in the ignored file `.local/operator-password`. It preserves existing configuration. Open `.env.local` in your editor and set **COINGECKO_API_KEY** to your own key. **APP_URL** defaults to `http://localhost:3000`. **SOLANA_RPC_URL** defaults to the public mainnet endpoint. If another server occupies port 5432, run `AFTERSHOCK_DB_PORT=55432 pnpm setup:local` instead on a fresh clone.

```sh
docker compose --env-file .env.local up -d --wait db
pnpm db:migrate
pnpm probe
pnpm bootstrap
pnpm dev
```

For **native PostgreSQL**, create an empty database owned by your local role, update DATABASE_URL in .env.local, and start at `pnpm db:migrate`. The migration command prints `Migrations current`. The probe checks paid API access, candles, trades, SOL prices and a real mainnet transaction. Bootstrap prints its cohort ID and pool counts. Counts vary with the provider window. In a **second terminal in the checkout**, run:

```sh
pnpm worker
```

Open [the local landing page](http://localhost:3000), [Observatory](http://localhost:3000/observatory), [status](http://localhost:3000/status) and [readiness check](http://localhost:3000/api/health/ready). The worker collects markets, enriches qualifying events, and stores coverage. An empty ledger immediately after setup means collection or enrichment is pending. To use a local production build, stop the development server and run `pnpm build && pnpm start`. [Operations and troubleshooting](docs/OPERATIONS.md)

### Historical clean-checkout verification · 12 December 2026

A fresh anonymous GitHub clone on Node 24.15.0, pnpm 9.15.9 and a new PostgreSQL 16 instance passed the public verifier, frozen-lockfile install, local secret setup, migrations, live provider probe, bootstrap, worker, build and integration tests. That run sampled **192 pools across 13 protocols**, retained 50 active pools, found 26 qualifying withdrawals and produced a reviewed 10-token study. Its local revision returned HTTP 200 and the same digest printed at publication. These are historical run counts; today's samples will differ. The native PostgreSQL path was exercised. Docker Compose needs an available Docker daemon.

## Research and verification

```sh
# After the worker has enriched actual qualifying withdrawals
pnpm study
# Copy the study UUID printed above
pnpm reproduce --id <study-uuid>
# Review the draft and its sources at /admin before publication
pnpm run publish --id <report-uuid> --digest <reviewed-draft-digest> --reviewed
pnpm test:live
pnpm exec tsx scripts/verify-study.ts
```

Sign in at [the local operator console](http://localhost:3000/admin) with the password saved by setup. Select the generated draft, open its exact preview, inspect the sample and sources, then confirm publication. Open the resulting link in a private window. A fresh collection can legitimately yield no qualifying events or no matched peers. The workflow surfaces those conditions.

A frozen revision includes the method version, study input digest, data as-of, source references and code revision. The archive stores compressed private calculation inputs. Reproduction reruns control selection, per-horizon analytics and cohort statistics from those inputs without calling a provider.

### Comparative market editions

In Research Studio, an authenticated operator can freeze a cross-DEX activity, base-mint fragmentation, token lifecycle or long-tail intelligence brief, inspect its sample and publish its exact edition. The brief adds a one-pool reserve sensitivity and descriptive data-quality screens. A lifecycle edition uses a case-sensitive mint, all registered pool relationships up to 100 pools and all stored direct events up to 150 events; larger histories are rejected rather than silently truncated. It reports observed pool formation, comparable recent reserve coverage and CoinGecko-classified events without asserting launchpad graduation or migration. Public readers can inspect the denominators and follow pool and source references. The equivalent local commands are:

```sh
pnpm market:study draft activity
# Use "brief" for the long-tail intelligence brief.
pnpm market:study draft brief
# To investigate one canonical Solana mint:
pnpm market:study draft lifecycle <mint-address>
pnpm market:study verify <edition-uuid>
# After reviewing /studio?preview=<edition-uuid> as an operator
pnpm market:study publish <edition-uuid> <reviewed-result-digest> --reviewed
```

## Tests

For a fresh Docker database, run `docker compose --env-file .env.local exec -T db createdb -U aftershock aftershock_test` once. With native PostgreSQL, create a separate local database whose name ends in `_test`. Set TEST_DATABASE_URL to that database. Each integration/browser suite uses a fresh disposable schema and synthetic upstream responses.

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

`pnpm test:e2e` rebuilds the current checkout before starting the isolated browser fixture, so browser checks cannot pass against an earlier `.next` build. The fixture uses a disposable PostgreSQL schema and synthetic upstream responses; the hosted verification records are separate.

Deterministic tests cover timestamp alignment, decimal arithmetic, missing outcomes, RPC semantics, lease contention, immutable revisions, API validation, browser replay, accessibility and authenticated publication. The live smoke and manual checks are recorded separately. [Implementation and gate status](docs/IMPLEMENTATION_STATUS.md)

## Architecture and operations

```mermaid
flowchart LR
  C[CoinGecko Pro] --> W[Validated ingestion]
  S[Solana RPC] --> W
  Q[Scheduled jobs] --> W
  W --> P[(PostgreSQL)]
  P --> A[Versioned event analytics]
  A --> R[Frozen studies and reviewed reports]
  P --> N[Next.js Observatory and replay]
  R --> N
```

Production uses Vercel Hobby, Neon Free and a 15-minute Vercel Schedule. Reads, jobs and reports share the same database. Recorded timestamps expose stale or partial coverage. The app enforces provider budgets and pauses scheduled work near the storage cap.

[Architecture](docs/ARCHITECTURE.md) · [HTTP contracts](docs/API.md) · [Data dictionary](docs/DATA_DICTIONARY.md) · [Methodology](docs/METHODOLOGY.md) · [Operations and troubleshooting](docs/OPERATIONS.md) · [Build specification](BUILD.md)

![DEX Intelligence comparing reported reserves across monitored protocols](docs/screenshots/dex.png)

![Reviewed long-tail brief with its largest-pool sensitivity](docs/screenshots/report.png)

## Attribution and license

[Powered by CoinGecko API](https://www.coingecko.com/en/api) · [Solana Explorer](https://explorer.solana.com) · [TradingView Lightweight Charts](https://tradingview.github.io/lightweight-charts/)

Original software is licensed under the [MIT License](LICENSE). Market data, provider marks and third-party libraries retain their own rights and terms. Bulk raw data export is disabled. Research is informational. [CoinGecko API terms](https://www.coingecko.com/en/api_terms) · [Long Tail Analytics, Data & Media track](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data)

## Hackathon build and release evidence

The repository began from an empty workspace on **12 December 2026**, during the Long Tail build window. The provider integrations, mainnet evidence checks, matched research engine, multi-DEX monitoring, immutable first publication and public interface were built for the Analytics, Data & Media track. [Hackathon compliance audit](HACKATHON_COMPLIANCE.md) · [Release status](docs/IMPLEMENTATION_STATUS.md)

### Collection health and event resilience

On [System status](https://after--shock.vercel.app/status), compare the oldest due task in each category with the latest scheduler invocation, recent completions, recent failures and cumulative terminal history. Monitoring coverage reports fresh snapshots, seven-day closed price candles, latest complete or partial trade windows, and holder observations against active-pool or distinct-mint denominators. A completed trade window may contain zero trades; a holder observation may omit the numeric count. Missing coverage is never presented as zero market activity. Liquidity freshness uses every active pool on a verified direct-event protocol: the page reports how many have a completed window within two polling intervals, how many have any completed window, and the oldest and newest cutoffs. One fresh pool cannot make the entire monitored direct-event sample look current. Historical tasks may wait for provider credits; a successful scheduler invocation and advancing coverage timestamps are the evidence that current observations resumed.

The worker also selects a bounded set of recent direct liquidity events for finalized Solana receipt checks. It skips an event already scheduled for verification that UTC day so a stalled or failed job cannot repeatedly occupy the daily selection slots and prevent older evidence from entering the queue. A receipt remains distinct from a verified USD valuation or a transfer-path migration.

On 15 December, the production database exceeded the application's 800 MB collection guard because expired response archives could not be reclaimed while the worker was stopped. Only expired archives were removed, lowering physical size from 803.7 MB to 436.7 MB. The worker now reclaims expired archives at 650 MB before applying the hard stop. This maintenance is tested in isolated PostgreSQL. The next scheduled run processed 138 jobs, advanced snapshots and liquidity coverage, and left zero due jobs at its 14:02 UTC checkpoint. The [live status page](https://after--shock.vercel.app/status) shows current freshness. [Incident and verification record](AUDIT_REPORT.md)

Anyone can use [Research Studio](https://after--shock.vercel.app/studio) without signing in to calculate a read-only working analysis: protocol reserve versus volume, base-mint pool fragmentation, largest-pool reserve sensitivity, 30-minute post-withdrawal resilience, or the observed lifecycle of a supplied Solana mint. The view shows its cutoff, denominators, source IDs, evidence links and limitations. Resilience requires five matched events **within a protocol pair** to report a comparative estimate; the working view shows each side's eligible outcome count and the maximum pairs possible before matching. Lifecycle preview requires a valid mint and sufficient multi-venue coverage and rejects histories beyond its bounded analysis limits. Its URL selects the question but the data can change after collection; it is not a frozen publication. Creating a permanent edition remains an operator-reviewed write. An operator can freeze a resilience edition using the protected form or `pnpm market:study draft resilience`, review the inputs and publish after approval. Verify an edition with `pnpm market:study verify <id>`.

The Studio edition list distinguishes published research from operator drafts and shows each edition's research type and exact UTC cutoff. Lifecycle entries use a short mint in the list for readability; the linked immutable edition displays the full canonical mint and its source-backed pool relationships.

The public [Research Lab](https://after--shock.vercel.app/research) and [Published Reports](https://after--shock.vercel.app/reports) use the same frozen-edition card structure, including publication time, research type, mint identity where applicable, CoinGecko attribution and a direct report link.

## Investigate data quality

Open [Data Integrity](https://after--shock.vercel.app/integrity) to compare reported event values, values remaining after anomaly screens, and independently reviewed USD. Inspect the [UOF / SOL withdrawal](https://after--shock.vercel.app/investigations/1795de50-fb98-48f2-86db-64f5c6d0341c#valuation) to see why precise onchain quantities can coexist with an unresolved USD valuation. The [frozen sensitivity supplement](https://after--shock.vercel.app/reports/market/3d080f69-0c54-49bd-8f26-6f4d90a79226/sensitivity/1) measures the impact of a single reported reserve on a 40-pool edition. [Validation rules](DATA_INTEGRITY.md) · [Reproduction](RESEARCH_REPRODUCIBILITY.md) · [Audit](AUDIT_REPORT.md)

### Public verification and current limitations

Run the expanded public check from the checkout.

```sh
node scripts/judge.mjs --sensitivity
```

It verifies Report 001 and the sensitivity supplement, including the pinned checksums and a fixed-point calculation of the protocol share before and after excluding the largest pool. The frozen result is 98.17672% → 63.06797%. No API key or local database is needed.

| Capability | Verified scope and current limit |
| --- | --- |
| Ecosystem discovery | CoinGecko's Solana DEX directory, bounded rotating discovery and an explicitly monitored sample. |
| Deep liquidity history | PumpSwap and Meteora DAMM v2 have documented endpoints and positive live probes. Pool-level capability indicators reflect stored coverage. |
| Solana evidence | Finalized receipts, pool association and supported instruction/vault checks. Real finalized instruction samples cover PumpSwap, Meteora DAMM v2, Raydium CLMM, Raydium CPMM and Orca Whirlpool; full protocol histories are not claimed. Five Raydium CLMM pools also passed account and mint checks through the read-only CLI. |
| Valuation | Original values remain traceable. UOF withdrawal quantities match its transaction, while the $442.23M USD mark remains unresolved. |
| Token identity | Canonical mint addresses, issuer reference checks and source-scoped market cap/FDV. Quote-token fields are withheld from base-token summaries. |
| Research | At the 15 December release check: one versioned shock report and six published market editions, plus a separately versioned sensitivity supplement. The long-tail brief includes one-pool sensitivity and nine flagged observations. The resilience sample has zero eligible cross-DEX pairs. |
| Public accessibility | Keyboard search, replay and table alternatives. Automated checks cover selected routes and viewports. The audit records remaining manual checks. |
| Hosted verification | Local release gates run with pinned tooling. GitHub Actions remains blocked by the account billing restriction. |

Current queue size, API use, transaction-balance backfill coverage and monitoring freshness belong to the live [System status](https://after--shock.vercel.app/status) page. The receipt worker schedules up to eight direct-event checks per cycle, giving investigated events priority while maintaining the existing monitoring and API budgets. HTTP 429 responses defer the job using Solana RPC's `Retry-After` guidance and do not turn a missing balance check into a completed record. A successful receipt with no comparable balance metadata is marked checked with zero stored changes; an unchecked receipt is shown as awaiting collection. Historical test counts and dataset sizes in this README describe the dated runs or immutable editions identified alongside them.

[Five-pool vault audit](DATA_INTEGRITY.md) · [Reproduction methods](RESEARCH_REPRODUCIBILITY.md) · [Release checklist](RELEASE_CHECKLIST.md) · [Detailed audit and remaining work](AUDIT_REPORT.md)
