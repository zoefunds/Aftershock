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
