# Data dictionary
Solana mainnet is the single network. Pool and mint addresses preserve their original case and are validated as 32 decoded bytes. Transaction signatures are 64 decoded bytes. All persisted times are PostgreSQL timestamptz and public timestamps use UTC. USD amounts and quantities use exact numeric storage and decimal-string serialization.

| Entity | Identity and measurement |
| --- | --- |
| Tokens and pools | Mint and pool address, DEX, base/quote identity, source capture and creation time when supplied. The pool name is display metadata. |
| Monitor cohort | Capture bucket, ordered discovery criteria, ranked pools, enabled status and exclusion reason. Retrospective membership is retained. |
| Snapshot | Pool and five-minute capture bucket, receipt timestamp, reserve USD, base-token USD, rolling 24h volume and swap counts. Capture is a local timestamp. |
| Liquidity event | Pool plus provider ID, block timestamp, kind, two positive token-leg amounts, combined provider USD, sender, provider block number and signature. Different events can share a signature. |
| Trade | Pool and provider ID, source/destination mint and amount, USD volume, actor, timestamp, optional anomaly flag. Direction is determined relative to the research mint. |
| Candle | Pool, base mint, USD, interval seconds, bucket start, OHLC and USD volume. Close occurs at start plus interval. |
| Benchmark | SOL/USD timestamp and price. Alignment checks resolution and lag. |
| Source record | Internal source UUID, provider, path template, bounded parameters, retrieval timestamp, schema version and SHA-256 of validated normalized response. |
| Coverage window | Scope, data kind, requested interval, completion state, reason and source IDs. An exhausted empty page can cover a window with zero events. Failed or truncated history cannot. |
| Investigation | Deterministic detector key, trigger, time, observed severity, enrichment state, data as-of and method. Horizon metrics include nullable value, unit, status, reason and source/alignment inputs. |
| RPC evidence | Signature, retrieval time, outcome, slot, block time, account/program list and association. Semantics are recorded separately. |
| Study | Fixed cohort, parameters, input digest, primary observations, outcomes, controls, exclusions and aggregate results. Completed data is immutable. |
| Report | Stable slug, report series number, editable draft and expected digest. Published versions store immutable payloads with a publication timestamp. |
| Jobs and attempts | Idempotency key, kind, bounded payload, priority, retry base, lease token, lease expiry, progress and sanitized error. A stale lease cannot complete a newer attempt. |

## Retention and rights
Production stores normalized observations for research and attribution. Retention cleanup prunes old detailed trades while preserving derived study inputs, frozen results and provenance references. Raw bulk redistribution is disabled. Historical access and continued storage are subject to the provider agreement. Public reports expose bounded derived results and source references.

[CoinGecko API terms](https://www.coingecko.com/en/api_terms) · [Attribution guide](https://brand.coingecko.com/resources/attribution-guide)

`pool_identity_conflicts` retains the registered and incoming identities, source UUID and capture time for contradictory observations. `valuation_reviews` holds immutable independently reconciled USD amounts and evidence. `event_valuations` projects rule flags, status, earlier price close and reserve capture, both source IDs and any review. The numeric units, comparison windows and null policy are specified in [Data integrity](../DATA_INTEGRITY.md).

`base_market_snapshots` exposes source-scoped base-token cap, FDV, return and buy/sell fields. `market_latest.base_fields_applicable` is false when the token-specific source request addressed a different mint or lacks the required mint provenance. The underlying `pool_snapshots` retains every original provider mark. The investigation vault table uses signed, exact net token units from finalized balances with the mint-specific decimal shift.
