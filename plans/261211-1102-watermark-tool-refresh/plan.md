---
title: "Watermark tool redesign and email-based quota accounts"
description: "Refresh the watermark tool and add email accounts with persistent image-export quotas on the existing Prisma/PostgreSQL deployment."
status: in-progress
priority: P2
progress: 70%
branch: "master"
tags: [frontend, backend, database, api, auth, feature]
blockedBy: []
blocks: []
created: "2026-12-11T04:03:02.762Z"
createdBy: "ck:plan"
source: skill
---

# Watermark tool redesign and email-based quota accounts

## Overview

Redesign the landing page and watermark workspace, add practical watermark/export workflows, and add verified-email accounts with server-side usage entitlements. Preserve browser-only image processing and reuse the existing Prisma/PostgreSQL database on Vercel after reconciling it with this checkout.

Pricing: Free includes 10 final exports per verified account; Basic at 10,000₫ grants 50 additional non-expiring exports; Pro at 20,000₫ grants unlimited usage. SePay orders are matched to verified email accounts using unique order codes in transfer content. Preview renders and ZIP packaging do not consume uses. A use is charged once a final output Blob is valid and the server accepts its unique operation ID; retain individual Blobs for download recovery if ZIP packaging fails.

## Scope

- Keep Next.js App Router, `/`, `/watermark`, existing upload/position/opacity/size/padding/remove/clear/download behavior, and client-side image bytes.
- Add email OTP login with pre-auth throttling, quota status, custom text/logo watermark, live preview, PNG/JPEG/WebP, ZIP export, per-image progress/errors, and explicit unsupported-GIF handling.
- Require a verified account and authoritative quota acceptance before every final image export/download; anonymous users may preview but must sign in before export.
- Replace dark gradient/glass template visuals with a light, flat, distinctive layout and restrained motion; support reduced motion; correct Vietnamese text and unsupported claims.
- Images never go to the server. Auth, entitlement, and usage requests do.

## Execution Strategy

Phases 1 and 2 can proceed in parallel with separate file ownership. Phase 3 integrates their API and processing contracts into the refreshed pages. Phase 4 checks the complete flows and deployment readiness.

```text
Phase 1 ─┐
         ├──> Phase 3 ──> Phase 4
Phase 2 ─┘
```

### File Ownership

| Phase | Owned files/area | Dependency |
|---|---|---|
| 1 | Prisma/auth setup, schema, `lib/auth*`, `lib/prisma.ts`, `app/api/auth/**`, `app/api/usage/**` | None; reconcile actual repo/deployment first |
| 2 | New `lib/watermark/**` image validation/render/batch/archive primitives | None; parallel with Phase 1 |
| 3 | `app/page.tsx`, `app/watermark/page.tsx`, `app/globals.css`, `app/layout.tsx`, focused UI components | Phases 1 and 2 |
| 4 | Acceptance/deployment walkthrough; no planned code ownership | Phase 3 |

## Phases

| Phase | Name | Status |
|-------|------|--------|
| 1 | [Reconcile Prisma and build email auth and quota API](./phase-01-reconcile-prisma-and-build-email-auth-and-quota-api.md) | In progress — deployed schema and environment not available |
| 2 | [Build browser image processing and batch export primitives](./phase-02-build-browser-image-processing-and-batch-export-primitives.md) | Completed |
| 3 | [Redesign landing and watermark workspace with pricing](./phase-03-redesign-landing-and-watermark-workspace-with-pricing.md) | Completed |
| 4 | [Validate the integrated account and watermark experience](./phase-04-validate-the-integrated-account-and-watermark-experience.md) | In progress — staging walkthrough pending |
| 5 | [Add SePay order matching and verified webhook](./phase-05-sepay-webhook-and-order-matching.md) | Implemented — deployment configuration and database migration pending |

## Dependencies

- Existing Vercel Prisma/PostgreSQL deployment and the proposed Prisma schema in this checkout must be reconciled before migration; the deployed schema and version are not available here.
- Email sign-in requires a configured email sender and verified sender/domain.
- The owner supplied Basic/Pro QR images; unique order codes must replace the prefilled transfer description to associate payment with an account.
- No cross-plan dependencies detected.

## Implementation Status — 2026-12-11

- Browser image pipeline and both UI routes are implemented; lint, production build, and Prisma schema validation pass.
- Email auth, OTP throttles, quota APIs, and manual grant command are implemented against the proposed Prisma schema.
- SePay order creation, transaction API verification for No Auth webhooks, duplicate protection, purchase grants, QR display, and order status polling are implemented against the proposed schema.
- **Deployment blocker:** no migration was generated or applied; reconcile the live schema and configure the SePay API token and receiver account in Vercel before enabling production account purchases.
- `npm audit fix` updated Next.js to 16.5.1 and removed the critical runtime advisory. Four high findings remain in Prisma 6 CLI/config transitive dependencies; the major-version upgrade is deferred until the existing deployed Prisma version is reconciled.

## Success Criteria

- A verified account receives 10 initial uses, a manual 10,000₫ grant adds 50 non-expiring uses, and a 20,000₫ grant switches to unlimited.
- Every accepted output image consumes one use; failed outputs do not; retries and parallel requests do not double-charge or overdraw finite quota.
- Images stay local; supported exports are PNG/JPEG/WebP; ZIP and per-image batch outcomes work.
- Both pages use the approved light, flat, accessible visual direction; pricing claims and Vietnamese copy are accurate.
- Auth, quota, formats, batch failures, responsive layout, and reduced-motion behavior pass the phase 4 acceptance walkthrough.

## Red Team Review

### Session — 2026-12-11

**Findings:** 7 (7 accepted, 0 rejected)  
**Severity breakdown:** 0 Critical, 3 High, 4 Medium

| # | Finding | Severity | Disposition | Applied To |
|---|---|---|---|---|
| 1 | Throttle pre-auth OTP requests | High | Accept | Phase 1 |
| 2 | Scope export idempotency IDs to account | Medium | Accept | Phase 1, Phase 3 |
| 3 | Gate final exports on verified login/quota | High | Accept | Phase 1, Phase 3 |
| 4 | Exempt preview renders from quota | High | Accept | Phase 2, Phase 3 |
| 5 | Make manual purchase grants idempotent | Medium | Accept | Phase 1 |
| 6 | Define billable export event and download recovery | Medium | Accept | Phase 1, Phase 3, Phase 4 |
| 7 | Preserve individual downloads when ZIP creation fails | Medium | Accept | Phase 2, Phase 3, Phase 4 |

Evidence: current auth/quota guards do not exist (`app/watermark/page.tsx:177-193`, `407-408`); exports use short random image IDs (`app/watermark/page.tsx:52-55`); output Blob creation and browser download are separate (`app/watermark/page.tsx:159-170`, `195-210`); the landing page email field is not a purchase flow (`app/page.tsx:391-399`).

### Whole-Plan Consistency Sweep

- Files reread: `plan.md`, all four `phase-*.md` files.
- Decision deltas checked: 7 red-team findings.
- Reconciled stale references: 7.
- Unresolved contradictions: 0.
