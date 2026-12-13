# Architecture
AFTERSHOCK is a TypeScript Next.js App Router application with a PostgreSQL job queue. SQL migrations and parameterized pg queries preserve exact numeric values. React renders server-side reads. Replay playback holds only local historical state. Lightweight Charts loads on the client. React escapes provider names and report introductions.

```mermaid
flowchart LR
  CG[CoinGecko Pro] --> Adapters
  RPC[Solana mainnet RPC] --> Adapters
  Scheduler[Vercel Schedules or Node worker] --> Queue[(Leased PostgreSQL jobs)]
  Queue --> Adapters
  Adapters --> DB[(Private PostgreSQL)]
  DB --> Metrics[Event metrics and peer selection]
  Metrics --> Study[Frozen study]
  Study --> Draft[Report draft]
  Draft -->|Operator reviews digest| Revision[Immutable revision]
  DB --> UI[Next.js public views and bounded API]
  Revision --> UI
```

## Trust boundaries
Only the server and operator CLI access upstream APIs and the database. The public API reads stored, bounded records. Opaque operator session tokens are hashed before storage. Mutations require the expected origin and a custom JSON request header. Scheduled POST calls require a separate bearer secret. Source records retain request metadata and digests. Provider payloads are normalized and bounded, and market observations are excluded from the source repository. New database tables have explicit ownership and private access controls.

## Production
One Vercel Hobby project hosts the UI and Node endpoints. Neon Free supplies durable Postgres through the Marketplace. A 15-minute Vercel Schedule invokes the handler with a bounded work loop. Work continues during the request. Long-running local operation uses the same leases through `pnpm worker`. The schedule can dispatch within a 15-minute jitter window. Read actual collection timestamps on the status page.

## Core files
The server folder contains adapters, ingestion, queue, read models, studies, publishing and auth. The domain folder contains validation and pure formulas. Browser components import read-model types only. Native PostgreSQL migrations are used in place of an ORM to express job locking, numeric domains, immutable records and snapshot isolation directly.

Migration 014 adds a read-only valuation projection over canonical liquidity events, bounded as-of joins to prices and reserves, independent USD review evidence and a pool identity conflict ledger. The public integrity interface uses stored PostgreSQL data. It cannot enqueue jobs or consume CoinGecko credits. Frozen studies keep their original input rows. The versioned sensitivity supplement recomputes from an explicitly published activity edition.

Token-specific discovery is also a source of pool membership. A token can be the quote asset. The base-market projection joins each stored snapshot to its exact provider request resource before exposing token-relative fields. Historical editions use frozen inputs. New resilience capture and public market reads use the scoped projection.
