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
gitleaks git --redact
pnpm audit --prod
```

Use the server-side Analyst key for the bounded provider probe, `pnpm test:live`. Keep provider credentials and operator tokens out of browser requests and release logs. Review the additive migrations and pre-release database backup. Restore the backup into an isolated database built at the previous migration level, apply the upgrade twice and compare immutable digests, event counts and snapshot counts. Production writes require the migration and hosting credentials documented in the runbook.

After alias promotion, verify the Observatory, a real replay, every published edition, the Data Integrity filters, versioned supplement, readiness response, keyboard navigation and mobile layout. Record the commit, deployment ID, measured results and remaining omissions in [the audit](AUDIT_REPORT.md). The owner handles entry eligibility, accepted-host video upload and final submission.

Migration 015 was applied twice to the restored production copy. Event counts and all frozen report digests remained identical. Its regression suite passed 14 PostgreSQL tests. The follow-up release also passed 23 unit tests, formatting, lint, TypeScript and the optimized production build. The release audit records production measurements separately from isolated test results.

Migration 016 was applied twice after a private production backup. Its new `brief` study kind passed the 17-case PostgreSQL integration suite. The previously published activity digest and the first frozen brief draft both reproduced unchanged after the method upgrade. The reviewed `market-brief/2` edition has a public permanent URL and passed anonymous desktop/mobile rendering checks. `node scripts/judge.mjs --brief` verifies its public result digest and fixed-point sensitivity arithmetic from a clean clone without credentials. Full input replay remains an operator-side check. The final presentation checks are recorded in the implementation status document.

On 15 December, commit `7df170b` deployed as `dpl_9HfbckwJAukYfFBN4oB86WKn1btH` and was confirmed READY on the public alias after a CLI status timeout. The token reserve comparison fix passed 56 unit tests, 34 PostgreSQL integration tests, six isolated Playwright workflows, formatting, lint, typecheck and a production build. An anonymous CASH profile read passed at 1440px and 390px with no page exceptions or document overflow; it excluded 18 older or undated observations from the two-pool comparable reserve denominator. Public readiness returned HTTP 200, `node scripts/judge.mjs --brief` reproduced both published checks, and the production dependency audit found no known vulnerabilities. The browser suite must run separately from `pnpm build` because both use the local Next output directory.

The cross-DEX release `1603def`/`dpl_FKazdx3oej7fpcCMB1nhs71EbUWg` made Observatory and DEX reserve shares use the same one-hour capture cohort. A PostgreSQL regression verifies exclusion of a stale $999,999,999 mark and retention of a current zero. The presentation follow-up `be188be`/`dpl_5zhVBqQsLtVhDXBVxUexMc5dmXxb` replaced 28 zero-monitoring table rows with an expandable directory and distinguishes positive shares below 0.1%. Both releases were READY on the public alias. The latter passed all local gates and anonymous desktop/mobile DEX checks; the live no-pair state correctly discloses the retained snapshot gap.
