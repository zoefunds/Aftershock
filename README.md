# AFTERSHOCK

**Every market move has a story. Find the evidence.**

AFTERSHOCK helps researchers and journalists investigate liquidity withdrawals on Solana. Open an event, replay its price and trading history, inspect the finalized transaction and compare the response with contemporaneous peer pools.

[Open the Market Observatory](https://after--shock.vercel.app) · [Read Report No. 001](https://after--shock.vercel.app/reports/anatomy-of-a-liquidity-shock-cbd279457a/1) · [Inspect the frozen study](https://after--shock.vercel.app/research/d2f7a3c0-0024-42b7-87e1-a9789e6c80ad)

![AFTERSHOCK Market Observatory with actual monitored withdrawals](docs/screenshots/observatory.png)

## First publication

The first frozen study contains **120 discovered PumpSwap pools, 40 monitored mints and 61 qualifying withdrawals**. Keeping the earliest event per mint left 37 observations. At five minutes, 24 had at least three valid matched-control returns. The median peer-adjusted difference was **−0.66 percentage points**. At 30 minutes only six retained events had sufficient peer outcomes. Each horizon carries its own denominator.

The [ALM / SOL investigation](https://after--shock.vercel.app/investigations/e6f7df17-4f9b-4b45-b545-d3bbe78e64ba) links its provider observation to a successful finalized transaction containing the pool account. Its five-minute raw return measured +0.715116%. Historical reserve was unavailable. The report records the limitations of retrospective, volume-ranked discovery and observational comparisons.

![Historical replay and RPC evidence for ALM / SOL](docs/screenshots/replay.png)

## How CoinGecko API is used

A server-side Analyst key authenticates to CoinGecko Pro. The Solana DEX directory resolves protocol identities. The collector interleaves volume-ranked pools from each sampled protocol. Token-pool and token-information lookups supply related markets and holder counts where available. Finalized Solana account owners identify specific market programs. The original frozen study used Megafilter on PumpSwap. Batched pool data supplies captured reserves and activity. Cursor-paged liquidity events identify actual removals using the combined USD value of both legs. Selected-mint five-minute OHLCV, trade ranges and SOL/USD benchmark observations supply the research windows. Missing history, capped pages and stale data have explicit states. Every public chart and report cites CoinGecko.

The complimentary key expires on **31 December 2026**. Public page views use stored observations. The provider matrix records actual entitlement probes and sample sizes. [CoinGecko documentation](https://docs.coingecko.com/reference/endpoint-overview) · [Capability record](docs/API_CAPABILITIES.md)

## How Solana is used

AFTERSHOCK decodes case-sensitive addresses and signatures, then queries Solana mainnet using finalized jsonParsed getTransaction with version 0 support. It compares the returned signature, meta outcome and accounts with the provider observation. Pool account presence corroborates context. The original provider classifies the liquidity action. Readers can open Solana Explorer without connecting a wallet. [Solana RPC reference](https://solana.com/developers/docs/rpc/http/gettransaction)

## Run locally

Use Node 24.15.0, pnpm 9.15.9 and PostgreSQL 16 or newer. This repository was created from an empty workspace on 12 December 2026. Real production data resides in private PostgreSQL storage. Test fixtures are isolated from application routes.

```sh
nvm use
corepack enable
pnpm install --frozen-lockfile
cp .env.example .env.local
```

Set a private DATABASE_URL, COINGECKO_API_KEY, SESSION_SECRET, CRON_SECRET and ADMIN_PASSWORD_HASH in .env.local. APP_URL must exactly match the browser origin. Supply a trusted mainnet SOLANA_RPC_URL where archive access is needed. Generate each session/cron secret separately with `openssl rand -hex 32`. To generate the scrypt hash without putting a password in shell history:

```sh
read -rs 'operator_password?Operator password (at least 14 characters): '
printf '%s' "$operator_password" | pnpm --silent run admin:hash
unset operator_password
```

For the included Docker database, provide POSTGRES_PASSWORD to Compose and use the matching private password in DATABASE_URL. The service binds only to loopback. An existing local PostgreSQL installation works as well.

```sh
docker compose --env-file .env.local up -d db
pnpm db:migrate
pnpm probe
pnpm bootstrap
pnpm dev
# Second terminal in this checkout
pnpm worker
```

Open http://localhost:3000 for public reads and /admin for protected operations. With a migrated database and no key, public views show setup/coverage states. For a production build, run `pnpm build` and `pnpm start`. Local operating defaults and the hosted Hobby cadence are documented in [operations](docs/OPERATIONS.md).

## Research and verification

```sh
pnpm study
pnpm reproduce --id <study-uuid>
# Review the draft and its sources at /admin before publication
pnpm run publish --id <report-uuid> --digest <reviewed-draft-digest> --reviewed
pnpm test:live
pnpm exec tsx scripts/verify-study.ts
```

A frozen revision includes the method version, study input digest, data as-of, source references and code revision. The archive stores compressed private calculation inputs. Reproduction reruns control selection, per-horizon analytics and cohort statistics from those inputs without calling a provider.

## Tests

Create a separate local database whose name ends in `_test`. Set TEST_DATABASE_URL to that database. Each integration/browser suite uses a fresh disposable schema and synthetic upstream responses.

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

![Frozen study and matched response distribution](docs/screenshots/research.png)

![Reviewed first publication and its sample](docs/screenshots/report.png)

## Attribution and license

[Powered by CoinGecko API](https://www.coingecko.com/en/api) · [Solana Explorer](https://explorer.solana.com) · [TradingView Lightweight Charts](https://tradingview.github.io/lightweight-charts/)

Original software is licensed under the [MIT License](LICENSE). Market data, provider marks and third-party libraries retain their own rights and terms. Bulk raw data export is disabled. Research is informational. [CoinGecko API terms](https://www.coingecko.com/en/api_terms) · [Long Tail Analytics, Data & Media track](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data)
