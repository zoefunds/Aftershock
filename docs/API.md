# HTTP interface
All public reads are under `/api/v1`. The server returns JSON containing data and metadata with UTC asOf, freshness, coverage, a request ID and optional nextCursor. Decimal measurements are strings. A missing metric carries its calculation status and reason. Store a returned opaque cursor and pass it unchanged to the next request.

| Read | Parameters and response |
| --- | --- |
| overview | period=24h or 7d. Counts, scoped flow buckets, featured report and recent investigations. |
| events | period, from/to UTC, dex, kind=liquidity_withdrawal, severity, verification, q/search, sort=latest or magnitude, limit 1–50, cursor. Stable timestamp/amount and UUID tie-break. |
| events/{id} | Trigger, source, matched metrics by horizon, related events and bounded coverage windows. |
| events/{id}/replay | window=30m, 1h, 6h or 24h after the trigger. Includes one hour of pre-event context. Bounded closed candles, benchmark, flow/trade markers and measured reserves. |
| events/{id}/evidence | Source ID, provider event ID, signature and independent RPC, pool and semantic states. |
| events/{id}/comparison | horizon in seconds, one of 300, 1800, 3600, 21600, 86400. Controls, distances, data coverage and calculated differences. |
| pools | Search q, limit and address cursor. Stored pool directory. |
| pools/{address} | Pool/mint identity, latest snapshot, related investigations and same-mint pools. |
| pools/{address}/capabilities | Read-only pool coverage with state, explanation and finalized account-owner information where available. A positive state is derived from actual observations. |
| protocols, ecosystem, markets | Directory and monitored aggregates. Ecosystem accepts dex. Markets accepts dex, q, reserve, cap, days, active and anomaly. |
| market-studies/{id} | Public immutable comparative market edition and its frozen inputs after operator review. |
| pools/{address}/candles | window=1d or 7d. Up to 1,500 stored five-minute bars. |
| search | q of 3–100 characters. Bounded stored pool, event and published report matches. |
| studies, studies/{id} | Published studies and frozen aggregate results. Private studies require operator access. |
| reports, reports/{slug} | q, limit and cursor for the archive. Optional positive version for an exact published revision. |
| status | Provider last successes, cadence, queue counts and `liquidityCoverage` for active pools on verified direct-event protocols. `eligible` is the denominator, `observed` have any completed window, and `recent` have one within two polling intervals. `oldest` and `newest` are the completed cutoff range. `last_liquidity` and `asOf` identify the newest individual completed window; they do not establish complete cohort coverage. Freshness is partial when any eligible pool is missing or behind. `failed` is cumulative terminal job history, not recent failures. |

A public request for `/api/v1/events?period=7d&sort=magnitude&limit=5` returns the five largest qualifying removals in the requested sample. The status and data timestamps indicate applicable coverage. A successful empty list can mean either an empty eligible sample or no collection, depending on coverage. `GET /api/health/live` checks the process. `GET /api/health/ready` checks configuration and stored integration evidence.

## Operator endpoints
All browser writes require JSON, the configured application Origin and the X-Aftershock-Action header set to operator. Login issues an HttpOnly opaque session cookie.

| Method | Path under /api/v1/admin | Input |
| --- | --- | --- |
| POST | login or logout | Password at login. Logout revokes the current session. |
| POST | jobs | kind in discover, snapshot, health or enrich. Enrichment also needs a stored event UUID. Returns a 202 and poll URL. |
| GET | jobs/{id} | Status, attempt, scheduled time and sanitized error reason. |
| POST | jobs/{id}/retry | Requeue a terminal failed job. |
| POST | studies | cohort UUID, from and asOf ISO UTC timestamps spanning up to 90 days. Returns asynchronous job. |
| POST | reports | studyId of a frozen run. Returns a draft for operator review. |
| PATCH | reports/{id} | Expected digest and an editorial introduction up to 2,000 characters. |
| POST | reports/{id}/publish | Expected digest and reviewed=true. Creates immutable revision. |

The scheduler sends POST /api/internal/tick with a separate Authorization bearer secret. Credentials never belong in query strings. Errors use a stable code, safe message, retryable flag and request ID on versioned routes. Invalid input yields 400, private access 401, origin violations 403, missing records 404, revision conflicts 409, rate limits 429 and unavailable storage 503.

`GET /api/v1/integrity` returns per-protocol counts, reported/screened/validated gross USD and a bounded observation list. Filters include `period=24h|7d`, `dex`, `pool`, `mint`, `kind=add|remove`, `status`, `category`, `usd` (minimum), and `evidence=matched`. `GET /api/v1/overview` accepts `mode=reported|screened|validated` for event flow and qualifying withdrawals. Latest market marks remain provider-reported. Empty denominators and absent directional sums are null.

`GET /api/v1/market-studies/{id}/sensitivity/1` returns the versioned sensitivity result, input digest, supplement digest and historical cutoff for a published activity edition. Missing, private or inapplicable editions return the public not-found response. The route serves derived study outputs. Public reads never start provider collection.
