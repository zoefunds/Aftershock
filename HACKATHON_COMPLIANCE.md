# AFTERSHOCK · Long Tail compliance audit

**Track:** Analytics, Data & Media with CoinGecko Data. **Audit date:** 12 December 2026. **Internal build target:** before 14 December, Africa/Lagos. The published build window is 1–15 December. The Builder Kit specifies **15 December 2026 at 23:59 UTC** for submission.

The track rewards an original insight that people can inspect and share. AFTERSHOCK's primary demonstration is one qualifying withdrawal, its independently inspectable transaction, its matched five-minute response and a frozen cohort publication. The statuses below describe observed evidence. Judges determine merit and organizers determine eligibility.

[Official track, eligibility, judging and submission requirements](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data) · [Hackathon dates](https://superteam.fun/earn/hackathon/long-tail) · [Builder Kit deadline and attribution](https://faint-thicket-5vqq.here.now/)

## Eligibility and access

| Requirement | Implementation or entrant evidence | Status |
| --- | --- | --- |
| Entrant eligibility under Superteam Earn and CoinGecko regional terms | The entrant must confirm their own location, account, team and terms on Earn. Software and API access cannot establish personal eligibility. | Entrant confirmation |
| Built in the hackathon window or clearly identify qualifying new work | The project began from an empty repository on 12 December. The Git history records database, provider, research, UI and deployment milestones. The README describes the resulting build. | Repository history checked |
| One project entered in one track | The project and submission copy identify Analytics, Data & Media. The entrant controls entries filed through Earn. | Prepared for one track; filing pending |
| CoinGecko is core infrastructure | Discovery, reserve, price, OHLCV, trades, liquidity triggers and SOL comparison depend on CoinGecko. A missing key prevents live collection. Readiness checks require observed liquidity data. | Verified using authenticated REST calls |
| Meaningful Solana use | Finalized mainnet transaction retrieval verifies success and pool-account association. Pool-account owners disambiguate protocol implementations. No signature or funds are requested from a reader. | Verified for real transactions and accounts |
| Authentic observations and credential handling | Public research stores source IDs, sample bounds, calculations and limitations. Source rechecks and frozen input replay are available. The server supplies the key as a header. Redacted Gitleaks scan across all 9 commits and exact configured credential scan across 222 historical blobs preceded repository publication. | Passed at publication; repeat for final release |
| Complimentary access rules | A single server-side credential with application quotas, concurrency limits and retry bounds powers the project. Raw responses are private and time-limited. Public API reads are bounded application records. The grant ends 31 Dec 2026. | Implemented; extension depends on the issuer |

## Judging criteria and feature evidence

| Criterion or track lens | User-facing evidence | Source and integration | Verification |
| --- | --- | --- | --- |
| Usefulness to a named audience | A journalist can cite the exact report revision and open the transaction or study behind its conclusion. A researcher can distinguish unavailable baselines from measured outcomes. | [Replay](src/components/replay.tsx), [publication reader](src/components/publication.tsx), `GET /api/v1/events/{id}/evidence` | Real ALM/SOL replay and revision 1; external adoption unmeasured |
| Effective use of CoinGecko | Observatory and DEX Intelligence compare the monitored sample. Pool and token views disclose time, mint identity, protocol coverage and available holder data. | [Provider](src/server/provider.ts), [protocol adapters](src/server/protocols.ts), [ingestion](src/server/ingestion.ts), [market read models](src/server/ecosystem.ts). Solana DEX directory, DEX pools, multi-pool snapshots, token pools/info, OHLCV, range trades, liquidity events and SOL market-chart range | 217 unique pools in the first multi-DEX sample; 40 selected, 12 represented DEX identifiers. [Dated capability record](docs/API_CAPABILITIES.md) |
| End-to-end execution | A reader can run a keyless verification from a clone. An operator can configure PostgreSQL, probe providers, bootstrap, enrich, freeze a study, review a draft and publish. | [README walkthrough](README.md), [judge verifier](scripts/judge.mjs), [study and publication](src/server/study.ts), [worker](src/server/worker.ts), [browser checks](tests/e2e/workspace.spec.ts) | Production deployment and public report digest verified; fresh public clone passed live bootstrap, enrichment, study creation, frozen reproduction and local reviewed publication |
| Meaningful Solana integration | The evidence drawer separates transaction outcome, pool association and independently decoded semantics. An official program-ID match identifies implementation. | [RPC verifier](src/server/provider.ts), [program registry](src/server/programs.ts), `getTransaction`, `getMultipleAccounts` | PumpSwap and Meteora DAMM v2 each returned a real direct event with finalized success and a matched account |
| Design and three-minute demonstration | Observatory → event replay → transaction → matched study → shareable report. Keyboard playback, evidence selection, horizon selection and mobile navigation work without a wallet. | [Workspace](src/components/shell.tsx), [replay](src/components/replay.tsx), [charts](src/components/study-charts.tsx), [walkthrough](README.md) | Three post-amendment Playwright scenarios passed. Final timed video gate below |
| Originality, accuracy and shareability | The first report retained one qualifying event per mint and found a five-minute median peer-adjusted response of −0.657808 pp across 24 matched observations. It explains exclusions, multiple shocks, incomplete longer horizons and sample bias. | [Analytics](src/domain/analytics.ts), [frozen evidence](db/migrations/005_frozen_inputs.sql), `GET /api/v1/studies/{id}`, `GET /api/v1/reports/{slug}?version=1` | Reproduced 37 events and 185 horizon rows; independent public digest and median checks passed. Interpretation is observational |
| Additional investigation modules | Flow ledger and token timelines link market records to evidence. Candidate migration analysis requires same-mint event legs and inspects amounts, sender and time; insufficient evidence limits the classification. | [Flow ledger](src/app/flows/page.tsx), [classification](src/domain/migration.ts), [token profile](src/app/tokens/%5Bmint%5D/page.tsx), [contract tests](tests/unit/protocols.test.ts) | Classification boundary tested; candidate count depends on observed windows. These modules support interpretation and follow-up |

## Submission checklist

| Deliverable | Evidence | Status |
| --- | --- | --- |
| Live app or demo | [Production Observatory](https://after--shock.vercel.app), [collection status](https://after--shock.vercel.app/status), [original public research](https://after--shock.vercel.app/reports/anatomy-of-a-liquidity-shock-cbd279457a/1) | Live; verify incognito again at filing |
| Public GitHub source | [zoefunds/Aftershock](https://github.com/zoefunds/Aftershock), MIT license, lockfile and migrations. GitHub returned PUBLIC after the authorized secret scan. | Verified |
| Publicly viewable video of at most three minutes on YouTube, Loom or X | Official listing specifies these hosts. Check duration and anonymous playback on the submitted host. | Recorded MP4, 126.71 seconds, H.264 video, AAC narration and English captions. Accepted-host link outstanding |
| Judge-runnable README, example configuration, provider and Solana explanations | [README](README.md), [.env.example](.env.example), [local setup](scripts/setup-local.ts), [provider matrix](docs/API_CAPABILITIES.md) | Native PostgreSQL 16 walkthrough passed from a clean public clone. Docker Compose daemon unavailable on the validation host. |
| Two to four screenshots or GIFs | [Four product screenshots](docs/screenshots) correspond to the Observatory, replay, study and reviewed report. | Refreshed against the deployed multi-DEX interface |
| Credit CoinGecko wherever data appears | Linked shared chart/table attribution and publication credit, including print view. [Shared attribution](src/components/ui.tsx), [reader](src/components/publication.tsx), [provider attribution guide](https://brand.coingecko.com/resources/attribution-guide) | Implemented; final route and video inspection pending |
| Actual research tool and sample output, beyond a mockup or reskinned starter | Persistent ingestion, benchmark and matching engine, authenticated publication and immutable report revisions. [Public study](https://after--shock.vercel.app/research/d2f7a3c0-0024-42b7-87e1-a9789e6c80ad) | Verified |
| Submit via the official listing before cutoff | Owner reviews links, verifies eligibility and confirms submission through Earn. A deployment or repository push creates no submission receipt. | Entrant filing pending |

The sponsor encourages public progress updates. The public repository records development. Any social post or entrant declaration is an owner action. Prize activation terms apply only if selected and impose no additional application feature. The core workflow reads market evidence, performs research calculations and publishes findings. Its transaction links go to an explorer.

## Additional evidence for judging

| Criterion | Implementation and check | Status |
| --- | --- | --- |
| Original, shareable comparative analysis | A second immutable edition compares the distribution of reserve and volume across 40 pools and 11 protocol IDs. Source records, sample composition, outlier and scope are disclosed. See `src/server/market-study.ts`, `GET /api/v1/market-studies/{id}` and the [published edition](https://after--shock.vercel.app/reports/market/3d080f69-0c54-49bd-8f26-6f4d90a79226). | Verified against stored original responses and an independent aggregate |
| Meaningful Solana evidence | `src/domain/decoder.ts` and `src/server/protocols.ts` associate successful finalized outer instructions with the pool and compare token vault balance directions. | Live PumpSwap withdrawal and Meteora DAMM v2 removal confirmed |
