# Provider capabilities
On 12 December 2026 a private authenticated probe against CoinGecko Pro returned a successful ping and key usage. The issuer specifies Analyst access through 31 December 2026. The API labeled the plan “Other” and reported 500 requests/minute and 500,000 monthly credits. Application limits are lower. The unauthenticated key endpoint returned HTTP 401.
- Solana DEX discovery returned ID `pumpswap` for PumpSwap. Megafilter with network, resolved DEX and descending 24h USD volume returned a page of actual pools.
- PREDICT / SOL was the first pool in this probe. Its pool record included case-sensitive Solana token relationships, USD reserve, base-token USD price, provider creation time, volume and transaction buckets.
- The liquidity endpoint returned 8 records and a null next cursor. Combined volume, add/remove kind, block timestamp, signature, actor, token-leg amounts/prices and block number were present.
- A restricted one-hour range trade query returned two records at the requested page size. The response contained the anomaly flag, token direction, amounts, actor, volume and signature.
- Selected-mint five-minute OHLCV returned five buckets. SOL/USD range returned eleven observations in the requested hour. Granularity is validated per aligned horizon.
- Mainnet RPC getHealth returned ok. A health response alone cannot establish transaction existence.
- Meteora, holders, streaming and webhooks are disabled. The issuer excludes webhook access.
