---
phase: 1
title: "Reconcile Prisma and build email auth and quota API"
status: in-progress
priority: P1
dependencies: []
---

# Phase 1: Reconcile Prisma and build email auth and quota API

## Overview

Align the checked-out source with the user's existing Vercel Prisma/PostgreSQL deployment, then add verified-email accounts and authoritative quota endpoints. No separate backend repository or new database provider.

## Context and Findings

- Source currently has Next.js 16 App Router, React 19, and no Prisma dependency/schema/config in the checkout.
- User reports Prisma/PostgreSQL is already connected on Vercel. Treat the deployment as the source of truth only after reconciling its schema and package versions with this repository.
- Better Auth has a Prisma adapter and Next.js Route Handler integration. Email OTP/magic-link flow needs a transactional email sender.
- Reference: [brainstorm report](../reports/261211-0147-watermark-tool-brainstorm.md), [Better Auth Prisma adapter](https://better-auth.com/docs/adapters/prisma), [Better Auth Next.js integration](https://better-auth.com/docs/integrations/next), [email OTP](https://better-auth.com/docs/plugins/email-otp), [Prisma Postgres on Vercel](https://www.prisma.io/docs/guides/postgres/vercel).

## Requirements

- Functional: sign in/sign up with a verified email OTP; create Free entitlement with 10 uses; add 50 uses for a confirmed 10,000₫ purchase; set unlimited for a confirmed 20,000₫ purchase; expose current entitlement and a safe consume operation.
- Functional: require verified login and available quota before every final export; anonymous users may preview but cannot download a final output.
- Functional: identify users by immutable auth `userId`; match manual purchases against the verified email; record grant reference/time for audit.
- Functional: throttle email OTP by recipient and source, with resend cooldown and attempt caps; make each purchase grant apply at most once using a unique grant reference.
- Non-functional: keep DB secrets server-only; do not accept `userId`, quota, or plan from untrusted client payloads; never upload image bytes.
- Non-functional: atomic finite-quota consumption and idempotent retries; failed image encoding and live preview must not consume quota.

## Architecture

Next.js Route Handlers host Better Auth endpoints and authenticated entitlement/export operations. Better Auth uses the existing Prisma client/PostgreSQL. Add minimal models/fields for entitlement, usage operation, and purchase grant only after inspecting current schema. Each explicit final export creates a cryptographically random UUID; enforce a unique `(userId, operationId)` constraint. Authenticate before idempotency lookup. In one transaction, return the prior result for a duplicate or conditionally decrement (`remainingUses > 0`) and store the operation. Unlimited entitlements skip decrement. Live preview renders never call quota APIs. For a final export, create a valid output Blob, obtain server quota acceptance for its operation ID, then expose the download. Keep the accepted Blob available for retry if browser download initiation fails.

Manual grant fulfillment remains owner-operated with no dashboard or payment webhook. Use an owner-only local grant script (or equivalent protected transaction) that requires a unique purchase reference, verified account, and amount/tier; in one transaction create the grant record and update entitlement. A duplicate reference returns the existing grant without adding quota twice. Prisma Studio may be used for inspection, not unchecked counter edits.

## Related Code Files

- Modify: `package.json`, `package-lock.json` — install compatible Better Auth/Prisma packages only after version audit.
- Modify or reconcile: `prisma/schema.prisma`, Prisma config/client — use actual deployed schema/config; do not create a second database.
- Create: `lib/prisma.ts`, `lib/auth.ts`, `lib/auth-client.ts` — server/client setup following repo alias conventions after inspection.
- Create: `app/api/auth/[...all]/route.ts` — Better Auth handler.
- Create: `app/api/usage/consume/route.ts` — authenticated, idempotent quota consumption.
- Create: `scripts/grant-purchase.ts` — owner-only, idempotent manual grant by verified email and unique purchase reference.
- Modify: `.env.example` or deployment documentation — document variable names without secrets; only if such a template exists or is appropriate.

## Implementation Steps

1. Inspect Vercel project linkage, package/Prisma versions, current schema, and direct/pooled DB variable names without printing secret values. Reconcile the missing source files/dependencies before migration work.
2. Confirm the Prisma version is supported by the selected Better Auth adapter; if not, select a compatible adapter/version path without blindly downgrading the deployed app.
3. Add Better Auth email OTP handling using the existing PostgreSQL and a selected transactional email sender. Verify email before granting Free quota.
4. Add the minimal entitlement and usage-operation/grant data model; preserve existing user/data structures.
5. Configure pre-auth OTP resend cooldowns, per-address/source attempt caps, and provider sending limits before public sign-in.
6. Implement session-protected entitlement lookup and idempotent atomic quota consumption, with unique `(userId, operationId)` and authentication before duplicate lookup. Return clear exhausted/quota/network states.
7. Implement a local owner grant command with unique purchase reference and atomic grant ledger + entitlement update; do not add a public admin route.
8. Document local/deployment environment variables and migration/deploy order. Never expose database/auth/email secrets to client bundles.

## Success Criteria

- [ ] Existing Vercel Postgres is used; no duplicate DB/provider is created.
- [ ] Verified account receives exactly 10 Free uses once; repeated sign-in does not reset quota.
- [ ] Manual 10,000₫ grant adds 50 non-expiring uses; 20,000₫ grant sets unlimited.
- [ ] Simultaneous requests cannot decrement finite quota below zero; repeated operation IDs do not double-charge.
- [ ] Reusing an operation ID under another account cannot bypass quota; each user-scoped operation is authenticated and unique.
- [ ] Duplicate purchase references do not grant additional uses twice.
- [ ] OTP sending is throttled before login and bounded by provider limits.
- [ ] Preview operations are free; every final export is gated by verified session and quota acceptance.
- [ ] Failed image encoding is not billed; auth and quota endpoints reject unauthenticated requests.
- [x] Email sender and deployment configuration are documented with no secret values committed.

## Implementation Notes — 2026-12-11

- Added Better Auth email OTP with Resend, account/email throttles, database-backed source and quota rate limits, entitlement/usage/grant models, protected usage routes, and the local idempotent grant command.
- Added `.env.example`, README setup notes, and a Prisma 6 schema; generated and validated Prisma Client/schema.
- **Deferred:** deployed Prisma schema/version reconciliation, migration creation/application, and live OTP/quota/grant walkthrough. No DB credentials or deployed schema are present in this checkout. Do not run `db:migrate:deploy` until the existing schema has been merged and reviewed against staging.

## Risk Assessment

- Prisma or Better Auth version mismatch can block adapter integration. Gate migrations on inspecting the deployed version; use official compatible adapters.
- Local source and Vercel config may differ. Do not overwrite production env; bring intended config into source and verify preview/production target explicitly.
- If output is generated locally but quota API fails, the client must not silently offer an unmetered download. Keep the Blob pending and retry the same operation ID, or show a recoverable state.
- Client-side processing is inspectable. This is honest-account usage metering, not DRM; document the limitation and keep server quota authoritative for normal app flows.
- Email links/OTP need delivery, resend limits, and safe callback URL configuration.

## Security Considerations

- Derive user identity from a verified server session, never request JSON.
- Require recipient/source OTP cooldowns and attempt limits before launch; rate-limit quota endpoints as a separate abuse safeguard.
- Validate operation ID as a cryptographically random UUID, enforce unique `(userId, operationId)`, and authenticate before duplicate lookup.
- Require unique purchase references and apply grants transactionally to avoid accidental duplicate credits.
- Do not return purchase/grant identifiers or other account data unnecessarily.
- Apply DB migration using a safe preview/staging flow before production.

