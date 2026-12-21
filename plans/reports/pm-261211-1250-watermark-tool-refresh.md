---
date: 2026-12-11
type: implementation-progress
plan: ../261211-1102-watermark-tool-refresh/plan.md
status: in-progress
---

# Progress report: watermark tool refresh

## Completed

- Phase 2 browser image pipeline: validation, text/logo rendering, PNG/JPEG/WebP, bounded batch processing, ZIP packaging, collision-safe names, browser-only previews and outputs.
- Phase 3 UI: light Vietnamese landing/tool screens, pricing, email OTP/account state, responsive controls, reduced motion, per-image statuses, retries and export downloads.
- Phase 1 implementation: Better Auth + Resend OTP, Prisma auth/entitlement/usage/grant/throttle models, protected idempotent usage API, and manual grant CLI.
- Updated Next.js and matching ESLint config to 16.5.1; updated safe transitive dependencies.

## Verification

- `npm run lint` — passed.
- `npm run build` — passed with a temporary build-only `BETTER_AUTH_SECRET`.
- `npx prisma generate` — passed on Prisma 6.19.3.
- `npx prisma validate` — passed with a placeholder URL; no database connection was made.
- No automated tests were added or run. Code, UI, tester, debugger, docs, and git reviews were completed.

## Blockers

- The repository initially had no Prisma schema/dependency, and no deployed schema/version or database URL is available. The proposed schema is not yet reconciled; no migration was created or applied. Live sign-in, entitlements, and grants are not verified.
- Production needs `DATABASE_URL`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` configured server-side.
- Paid plans are displayed at 10,000₫ (+50 uses) and 20,000₫ (unlimited), but purchasing remains disabled until the owner supplies an official payment/contact channel.
- `npm audit fix` removed the critical Next.js advisory. Four high findings remain in Prisma 6 config/CLI transitive dependencies; the Prisma major version is deferred until deployment reconciliation.

## Next

1. Reconcile deployed Prisma schema and version with `prisma/schema.prisma`.
2. Generate/review a migration on staging, then configure email and database environment variables.
3. Walk through OTP, quota, grant idempotency, image exports, mobile, keyboard, and reduced-motion behavior against staging.
4. Publish purchase instructions before enabling paid-plan sales.
