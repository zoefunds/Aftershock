# Reproduce the published research

From a clean clone with Node 24, run `node scripts/judge.mjs`. This reads the immutable first report, checks its content digest and independently computes its five-minute peer-adjusted median from the published distribution. It also checks the selected transaction and study references. [README setup](README.md)

For a database containing the frozen activity or resilience edition, run `pnpm market:study verify <edition-uuid>`. Both studies store their inputs, cohort identifier, method, result and SHA-256. Publication checks both the recomputed and stored result against the frozen digest. [CLI](scripts/market-study.ts) · [verification implementation](src/server/market-study.ts)

The reserve sensitivity supplement uses exactly the frozen activity edition’s eligible pool rows. It identifies the largest reserve, orders ties by canonical pool address, reports its share, then recomputes the protocol numerator and sample denominator after removing that row. A second comparison excludes every reported reserve of at least $100M. Empty denominators remain missing. Version 1 hashes the original input digest together with the supplement result. Its historical edition retains the original publication digest. [Supplement method](src/domain/market-study.ts)

In the 40-pool edition, MONERO / SOL represented 95.06314% of marked reserves. Raydium CLMM’s share moved from 98.17672% to 63.06797% when this one observation was omitted. This is a sensitivity calculation on the frozen sample. It does not estimate Solana-wide economic liquidity or establish that the largest mark was wrong. The resilience edition separately contained zero comparable cross-DEX pairs and withheld a cross-DEX outcome estimate.
