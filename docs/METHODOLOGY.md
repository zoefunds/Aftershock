# Research methodology 1.0.0
The first frozen study used a volume-ranked PumpSwap sample on Solana. Six Megafilter pages supply up to 120 distinct pools. We choose the first pool for each new base mint up to the monitoring limit. Listing, survivor and indexer biases affect all interpretations. The selected universe was observed after some historical events.

## Event and response
1. A source removal qualifies at combined USD ≥5,000, or ≥500 with reliable withdrawal intensity ≥20%. Large means ≥25,000 USD or reliable intensity ≥50%. A relative trigger above 100% is inconsistent and excluded.
2. LWI is 100 × removed USD / reserve USD. Require a strictly prior, positive reserve observation at most 600 seconds old. Missing reserve leaves a dollar-triggered event eligible.
3. Align the latest completed five-minute price bucket ending at or before the trigger and follow-up. Both prices must be positive and observed, within 600 seconds of target. The follow-up must be later than the trigger. Skip empty-volume bars. Measure 5m, 30m, 1h, 6h and 24h horizons separately.
4. Return = 100 × (follow-up / baseline − 1). The SOL-adjusted difference is in percentage points. Benchmark spacing and lag must support the horizon. A horizon past the frozen as-of remains pending.
5. HHI sums squared observed address shares in USD volume. Exclude flagged anomalous trades. Report top-one and top-five shares, observed address count and known buy/sell volume. Incomplete pages, unknown USD or more than 10% unknown actor volume downgrade completeness. Classification requires 20 eligible trades.
6. Gross LRR is additions strictly after the trigger through the horizon divided by trigger USD. Net event flow is additions minus removals. Require full interval coverage and known values. Same-second flows with unknown order are explicitly counted as excluded. LRR can exceed one.
7. Evidence coverage counts passed checks divided by all applicable checks. Pending counts in the denominator. RPC checks the returned signature, finalized outcome and pool account presence. Semantic instruction decoding remains unverified.

## Matched study
Use the earliest qualifying event per mint for the primary sample. Each control must share DEX and quote mint, have another base mint, predate the trigger and have complete no-qualifying-shock coverage in the previous hour. Require twelve contiguous volume-bearing, completed bars. Use only data available by event time for matching features. Post-event shocks flag sensitivity and never influence selection.

Compute Euclidean distance from the difference in log(1+volume)/2, log(age+1 day), and asinh(volatility/0.02). Volatility is the population standard deviation of log close-to-close returns from the preceding hour. Full matching adds log reserve ratio when a valid treated baseline exists. Reduced matching omits reserve. Calipers require age+1 ratios from 1/3 to 3, reserve ratios from 0.2 to 5 where applicable, and distance ≤2.5. Resolve ties by case-sensitive address. Retain at most five distinct control mints. At least three usable control returns at a horizon are required for its peer-adjusted return.

Subtract the control median from each treated event return, then summarize event-level differences. Quartiles linearly interpolate between ordered values at (n−1)q. The normalized path adds 100 to each return and uses the same events at each horizon for treated and control curves. Horizon sample sizes vary. The distribution and sign denominator are displayed alongside the estimates. A one-observation horizon is descriptive. No uncertainty interval or significance test is reported.

## Reproduction
The report identifies its immutable revision, study digest, as-of and code commit. Canonical JSON sorts object keys lexicographically and retains array order, decimal strings and UTC timestamps. The study digest covers stored parameters, membership, observations and exclusions. Revision SHA-256 covers the exact draft payload. The live verification command checks provider observations and independently recomputes one return and the five-minute peer median.

```sh
pnpm study --cohort <cohort-uuid> --asOf <UTC-ISO-time> --from <UTC-ISO-time>
pnpm exec tsx scripts/verify-study.ts
```

Re-running acquisition later can change provider coverage and source IDs. Verify the frozen study input digest before comparing freshly collected data. Missing outcomes, inactive markets, routers grouping users, retrospective discovery and price resolution all constrain interpretation.

## Ecosystem monitoring and reproducibility
Current monitoring samples multiple DEXes, with a round-robin selection across volume-ranked provider lists. Additional directory entries rotate hourly. Each pool is counted once by address. A token is identified by its case-sensitive mint and can participate on either side of several pools. Figures describe the captured sample. One-hour reserve changes compare the same pools with paired snapshots. USD valuation changes alone cannot establish liquidity flow. A 20% absolute provider-reported 24h price move is an exploratory screen, independent of the withdrawal detector.

The token page's observed pool reserve HHI uses only distinct listed pools with non-null reserve observations within 60 minutes of the latest listed capture. HHI is the sum of squared pool shares of that comparable-window reserve total. Zero total reserve leaves HHI and shares missing, rather than assigning a zero concentration. Older, undated and missing observations remain in the table with explicit coverage states. The token's all-time discovered-pool and protocol counts are separate from the at-most-250-pool distribution display. Pool reserve includes both assets and does not measure token-owned liquidity or prove deposits, withdrawals or migration.

The immutable first study can be reproduced from normalized frozen evidence with `pnpm reproduce --id d2f7a3c0-0024-42b7-87e1-a9789e6c80ad` in its research database. Reproduction recalculates 185 horizon records across 37 observations and verifies the original summary and evidence digests.

## Cross-DEX resilience editions

The research generator selects documented direct-event protocols with successful entitlement probes. It counts qualifying withdrawals in a trailing seven-day window whose 30-minute horizon has elapsed and retains the earliest per base mint across that sample. Each output has its own denominator. Five nonmissing observations are required for a protocol median. The paired SOL-adjusted contrast additionally requires five one-to-one cross-DEX pairs. The report discloses age, reserve, volatility, withdrawal intensity, quote, time and optional market-cap matching criteria. Successful finalized transaction association and provider-classified event semantics remain separate evidence levels. Frozen inputs preserve observation IDs, source references, price closes, cap and reserve captures and the metric values used in the edition. A null comparison remains reproducible.

The integrity screen checks prior closed prices, source arithmetic and earlier reserves using versioned windows. It preserves original prices and uses the strict ten-minute baseline for withdrawal intensity. A later historical-price fetch may improve what researchers can measure about a past event. The price timestamp and the source retrieval timestamp are recorded separately. [Valuation rules](../DATA_INTEGRITY.md) · [Research reproducibility](../RESEARCH_REPRODUCIBILITY.md)

Market-cap, FDV, directional activity and price-change fields from token-address pool queries require the queried mint to match the registered base mint before use as base-asset attributes. Public pool-level reserves remain marked provider observations. The cross-pool replay aligns closed observations with the primary playhead and visible time range. Its return baseline becomes available when the selected pre-event close is knowable. [Data integrity investigation](../DATA_INTEGRITY.md)

## Long-tail market intelligence brief

Method `market-brief/2` freezes the latest observation within 60 minutes before the cutoff for each selected pool in the latest multi-DEX monitoring cohort. A pool enters paired reserve and trailing-volume denominators only when both USD values are present. Protocol shares divide the sum for eligible pools on that protocol by the eligible sample total; they are monitored-market shares, not ecosystem totals. Each pool address enters once, and the report records source IDs and capture times. The original `market-brief/1` draft remains reproducible with its original calculation and digest.

The sensitivity calculation sorts eligible pools by reported USD reserve, breaking ties by pool address. It removes exactly the largest pool, then recomputes total reserve and the reserve share of that pool's protocol. The resulting change measures dependence on one provider observation. It neither verifies the pool's USD valuation nor estimates a representative protocol share. Method 2 additionally lists pools whose reported reserve reaches $100 million or whose trailing 24-hour volume exceeds 100 times their reported reserve, using the existing market integrity screens. Flags do not exclude a pool or prove an incorrect valuation. Reserve includes both assets, so the brief does not count it as token-specific ownership or infer a deposit, withdrawal or migration. Input and result digests can be recomputed with `pnpm market:study verify <edition-uuid>` against the frozen research database.
