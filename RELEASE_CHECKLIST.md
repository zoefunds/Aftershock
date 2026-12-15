# Release verification

Use the pinned Node version in `.nvmrc` and pnpm 9.15.9. Run the commands below from the repository root. Integration and browser tests create disposable schemas on a loopback PostgreSQL database whose name ends in `_test`.

```sh
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
pnpm test:e2e
node scripts/judge.mjs
node scripts/judge.mjs --lifecycle
node scripts/judge.mjs --lifecycle-cross
gitleaks git --redact
pnpm audit --prod
```

Use the server-side Analyst key for the bounded provider probe, `pnpm test:live`. Keep provider credentials and operator tokens out of browser requests and release logs. Review the additive migrations and pre-release database backup. Restore the backup into an isolated database built at the previous migration level, apply the upgrade twice and compare immutable digests, event counts and snapshot counts. Production writes require the migration and hosting credentials documented in the runbook.

After alias promotion, verify the Observatory, a real replay, every published edition, the Data Integrity filters, versioned supplement, readiness response, keyboard navigation and mobile layout. Record the commit, deployment ID, measured results and remaining omissions in [the audit](AUDIT_REPORT.md). The owner handles entry eligibility, accepted-host video upload and final submission.

Migration 015 was applied twice to the restored production copy. Event counts and all frozen report digests remained identical. Its regression suite passed 14 PostgreSQL tests. The follow-up release also passed 23 unit tests, formatting, lint, TypeScript and the optimized production build. The release audit records production measurements separately from isolated test results.

Migration 016 was applied twice after a private production backup. Its new `brief` study kind passed the 17-case PostgreSQL integration suite. The previously published activity digest and the first frozen brief draft both reproduced unchanged after the method upgrade. The reviewed `market-brief/2` edition has a public permanent URL and passed anonymous desktop/mobile rendering checks. `node scripts/judge.mjs --brief` verifies its public result digest and fixed-point sensitivity arithmetic from a clean clone without credentials. Full input replay remains an operator-side check. The final presentation checks are recorded in the implementation status document.

On 15 December, commit `7df170b` deployed as `dpl_9HfbckwJAukYfFBN4oB86WKn1btH` and was confirmed READY on the public alias after a CLI status timeout. The token reserve comparison fix passed 56 unit tests, 34 PostgreSQL integration tests, six isolated Playwright workflows, formatting, lint, typecheck and a production build. An anonymous CASH profile read passed at 1440px and 390px with no page exceptions or document overflow; it excluded 18 older or undated observations from the two-pool comparable reserve denominator. Public readiness returned HTTP 200, `node scripts/judge.mjs --brief` reproduced both published checks, and the production dependency audit found no known vulnerabilities. The browser suite must run separately from `pnpm build` because both use the local Next output directory.

The cross-DEX release `1603def`/`dpl_FKazdx3oej7fpcCMB1nhs71EbUWg` made Observatory and DEX reserve shares use the same one-hour capture cohort. A PostgreSQL regression verifies exclusion of a stale $999,999,999 mark and retention of a current zero. The presentation follow-up `be188be`/`dpl_5zhVBqQsLtVhDXBVxUexMc5dmXxb` replaced 28 zero-monitoring table rows with an expandable directory and distinguishes positive shares below 0.1%. Both releases were READY on the public alias. The latter passed all local gates and anonymous desktop/mobile DEX checks; the no-pair state at that checkpoint correctly disclosed the retained snapshot gap. By 20:00 UTC on 15 December, the public comparison again showed eligible same-pool pairs across seven venue identifiers.

Migration 017 extended immutable market-study kinds for `token-lifecycle/1`. A private PostgreSQL 18 backup was checked before the hosted migration, which ran twice without changing prior frozen studies or publications. The new ORDYNALS edition reproduced its result digest before editorial publication. Commit `3e32644` deployed READY as `dpl_32wCCqAFrkVBgZuUyRdFzcg1p1Vg`; the public reader returned HTTP 200 at 1440px and 390px with all 37 event transaction links, no page exceptions or overflow, and zero automated WCAG A/AA violations. Local gates passed 58 unit tests, 35 PostgreSQL integration tests, six browser workflows, formatting, lint, typecheck and production build. The edition explicitly lacks finalized RPC event associations and cannot establish a launchpad graduation or liquidity migration.

A fresh public GitHub clone with Node 24 and no installed dependencies, API key or database passed `node scripts/judge.mjs --lifecycle` against the permanent edition. Its public result digest, source count, event classifications and fixed-point reserve arithmetic matched. The post-release production status page returned HTTP 200 with 40 active monitored pools, 13 venue identifiers, zero tasks due, 195 completed attempts and zero failed attempts in the preceding hour; its last market and direct-event captures were 18:45 UTC on 15 December. This is a dated operating snapshot, not a guarantee of future freshness. `pnpm audit --prod` found no known vulnerabilities; the redacted Git secret scan found no leaks through commit `b69fa22`.

The DEX wording release `51aa44f` deployed READY as `dpl_Gc8TsCve39mjjk6pfxNkyTFuRpMy` and passed anonymous desktop/mobile link, page-error, overflow and automated WCAG A/AA checks. A reviewed TENEO lifecycle edition adds a three-pool Meteora/PumpSwap case with seven matched finalized receipts and independently decoded event directions. Its zero recent reserve coverage is explicit. The reader correction `1e8f411` deployed READY as `dpl_8fMZSBSsKitNkRRfkuSB2FKLaNn2`; the desktop/mobile public checks confirmed the corrected missingness wording. A fresh public clone passed `node scripts/judge.mjs --lifecycle-cross` without dependencies or credentials. Four dated production screenshots now cover Observatory, replay, DEX comparison and the long-tail brief.
