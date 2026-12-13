# Market valuation and identity

The public Data Integrity view covers stored direct liquidity events in a rolling 24-hour or seven-day period. CoinGecko supplies original token amounts, mints and USD marks. Solana RPC can establish transaction success, participating accounts and, for supported decoders, instruction and vault direction. An independent USD review requires its own documented quantity source and the event-time USD price evidence for both mints. [Source contract](https://docs.coingecko.com/reference/pool-liquidity-events-contract-address) · [Solana transaction documentation](https://solana.com/docs/rpc/http/gettransaction)

## Valuation-screen version 1

| Check | Inputs and eligibility | Flag |
| --- | --- | --- |
| Recent price | Same pool and base mint, closed five-minute bar with positive volume. Its close must fall in the ten minutes ending at event time. Compare the larger of the two positive price ratios. | Ratio over 10 |
| Reserve context | Latest positive marked reserve captured strictly before the event within the preceding hour. | Event USD over 10 times that observation. LWI has a separate, stricter ten-minute baseline. |
| Combined legs | Provider base quantity × base price + quote quantity × quote price, computed with PostgreSQL numeric arithmetic. | Difference exceeds both one cent and 1% of reported USD |
| Mint identity | Compare both event mint identifiers with the registered pool pair. | Either mint differs or is missing |

Aggregation modes are **reported**, **screened**, and **validated**. Reported uses available provider USD. Screened removes observations with open flags. Validated includes only unflagged observations with a separate valuation review. Flags are descriptive criteria. Protocol sums show the observation counts and denominators. A sum with no eligible amount is missing. Live integrity views recompute when new historical observations arrive. The versioned research supplement uses the original frozen cohort instead. [SQL](db/migrations/014_valuation_integrity.sql) · [case audit](AUDIT_REPORT.md)

Market directory warnings draw attention to reported reserves of at least $100M, capitalization of at least $100B, market cap exceeding FDV by more than 5%, and 24-hour volume above 100 times positive reserves. These are transparent screening thresholds. A new pool’s issuer remains unverified unless its exact mint matches a documented reference. The original Unicode symbol and the canonical address remain available. [Mint and market rules](src/domain/identity.ts)

Each conflict between a priced pool observation and its registered mint pair, DEX, or known creation time is recorded with its source and incoming identity. The conflicting observation cannot supply a priced snapshot for the existing identity. An unresolved historical provider mark remains available in reported mode. Direct source packets are retained privately for a bounded period.

## Raydium CLMM pool and vault check

On 13 December 2026 at 02:24:23 UTC, one authenticated CoinGecko multi-pool response supplied all five requested markets. Source record `7a0e895f-9de8-454f-8c43-e80b58b017df` retained the original response. The checker compared the three normalized financial fields with their exact fields in the raw response. It then inspected finalized pool accounts at slot 480838985 and the corresponding vaults and mint accounts at slot 480838986. It checked the deployed program, the PoolState discriminator, both mint addresses, token-account owners, vault authorities and decimals. The unit balances below are independent of CoinGecko. The USD column is CoinGecko’s mark at retrieval. [Raydium program registry](https://docs.raydium.io/reference/program-addresses) · [Pinned PoolState definition](https://github.com/raydium-io/raydium-clmm/blob/6d7a0f82d2f293c553c69aaf943377367c6c4cc6/programs/amm/src/states/pool.rs) · [CoinGecko multi-pool contract](https://docs.coingecko.com/reference/pools-addresses)

| Pool label and account | Provider reserve USD | Base vault units | Quote vault units |
| --- | ---: | ---: | ---: |
| [Stellar / USDC](https://explorer.solana.com/address/BY8ArQQLMm1cJgwmx9to5JNNWX9vRWpQpowbqDZxTeGa) | 1,799,228,628.3589 | 14,989,831,781.180175 | 20,727.059381 |
| [MONERO / SOL](https://explorer.solana.com/address/7Bqxw8DRkHJc1iGcxbXJFqH9NPtJABetRSFQJsPEYaJp) | 1,693,894,005.6063 | 6,469,766.803226 | 2,507.114143381 |
| [USDC / USDT](https://explorer.solana.com/address/ExpAokrHsdxWUU6btUnWH3Nw4GrX3YiuRsybCE8Wk8fr) | 917,803,249.5632 | 928,156,109.321038 | 5.191441 |
| [BCH / USDT](https://explorer.solana.com/address/JC5j34NvqC8Ujuc3RQeXVgceqcothDRpoxzAXpfoQiRe) | 912,209,578.7694 | 4,999,972.683654 | 5,056.986548 |
| [RLSB / USDT](https://explorer.solana.com/address/9C6HKxDVFfDp5D2QoM9mNDbANYTRhHCVJrYAouG6koQD) | 347,582,862.4380 | 34,999,306,881.5821224 | 6,943.348704 |

These balances describe assets held in vaults at two closely spaced RPC reads. The accounts can include fees and liquidity outside the active CLMM price range. Pricing the base side requires a defensible base-mint USD price. The observations leave executable depth, circulating supply and independently priced economic reserves unresolved. The five labels are provider display names. Obtain the canonical mints in the public pool reader or repeat the check against a configured local database with an Analyst key.

~~~sh
pnpm exec tsx scripts/check-clmm.ts ExpAokrHsdxWUU6btUnWH3Nw4GrX3YiuRsybCE8Wk8fr
~~~

### Token-relative valuation fields

The original token-pools request that produced the displayed $172.24B market cap for USDC / USDT requested mint `Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB`, the quote in this pool. The same archived page supplied $171.33B for BCH / USDT and $172.26B for RLSB / USDT. In all three cases the response’s token price exactly equaled its quote-token price. The archived cap, FDV and reserve each matched the unmodified persisted decimal. A later pool-address lookup returned null market caps for all five check cases. The two endpoints have different token scope. [CoinGecko token-pools contract](https://docs.coingecko.com/reference/top-pools-contract-address)

Migration 015 checks the requested mint against the registered base mint before presenting market cap, FDV, 24-hour return or directional transaction counts as base-token fields. This applies to historical snapshots, directory filters and new resilience cohorts. It retains raw source values, pool-level reserves and volumes. A null cap is displayed as missing. [Read models](db/migrations/015_snapshot_token_scope.sql) · [Regression](tests/integration/ecosystem.test.ts)

Protocol totals include the latest stored record of each monitored pool. Reserve, volume and buy/sell coverage are counted independently and displayed beside their respective sums. Zero remains a reported value. Missing inputs remain absent, and the reporting denominator identifies partial sums. Snapshot age is measured at read time, with a notice for observations older than one hour.
