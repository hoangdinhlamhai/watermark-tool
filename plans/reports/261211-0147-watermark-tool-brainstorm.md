---
title: "Watermark tool refresh and quota-based accounts"
date: 2026-12-11
type: brainstorm-report
status: agreed-design
source: ck:brainstorm
---

# Watermark Tool Refresh and Quota-Based Accounts

## Summary

Redesign the landing page and watermark workspace around a light, flat visual system with restrained motion. Preserve existing watermark workflows, add practical preview/export capabilities, and introduce email login with per-account usage entitlements stored in the existing Prisma/PostgreSQL deployment. Keep image processing in the browser. Pricing is Free (10 successful image exports), 10,000₫ (50 exports), and 20,000₫ (unlimited).

The user approved this direction on 2026-12-11. Payment capture and entitlement granting are assumed to remain manual for the first release; no payment gateway or admin dashboard is included.

## Problem-First Framing

### 1. Solution-Jumping Diagnosis

The initial request proposed a light redesign, animation, and feature additions. Those are signals of a deeper issue: the product has a dark, gradient-heavy, generic landing page, while the actual tool offers a narrow, fixed-logo workflow and does not support some claims made on the landing page. Pricing and account needs surfaced as the product moved toward paid usage.

### 2. Underlying Problem

Users need a credible, easy-to-use browser-based watermark tool whose advertised capabilities match what it does. The owner also needs a low-operations way to identify customers and apply paid usage quotas without creating a separate backend service or new database product.

### 3. Assumptions and Validation

| Assumption | Risk if wrong | Validation |
|---|---|---|
| A cleaner, tool-first interface improves trust and task completion. | A redesign may not address the real drop-off. | Compare task completion and user feedback before/after release. |
| Per-image export is the clearest quota unit. | Users may expect a batch to count as one use. | Label the unit beside pricing and observe support questions. |
| Users will accept email login to retain quota across devices. | Login may add enough friction to reduce usage. | Track registration completion and anonymous-to-account conversion. |
| Manual payment confirmation is acceptable initially. | Purchase fulfillment may become slow as orders grow. | Review support workload and time-to-entitlement after launch. |
| Existing Prisma/PostgreSQL on Vercel can serve the workspace. | The checked-out source currently contains no Prisma package or schema. | Reconcile deployment configuration and source branch before implementation. |
| Local processing can remain private while account/quota checks use the server. | Some users may assume no data leaves the browser at all. | Explain that only authentication and quota requests reach the server; images do not. |

### 4. Problem Statement

- **Users/context:** people who need to watermark one or more images quickly, plus returning users who purchase additional export capacity.
- **Struggle:** the tool is visually noisy, watermark configuration is limited, preview is not representative, and batch export/status handling is weak.
- **Cause:** the landing page and tool were built as a starter-style template; entitlement and account flows do not exist.
- **Consequence:** users may distrust capability claims, face avoidable friction, or be unable to recover paid quota across browsers/devices.
- **Success:** a user can understand the product, sign in by email, preview and watermark images, see the exact quota effect, and retrieve files while image bytes remain local.

### 5. Alternative Problem Framings

- **UX credibility:** prioritize removing unsupported claims, fixing Vietnamese text, and making the tool immediately usable. Design changes and real preview matter most.
- **Batch productivity:** prioritize custom watermark content, output controls, predictable per-image progress, and ZIP delivery. The landing page should explain those capabilities accurately.
- **Low-operations monetization:** prioritize email identity, safe quota accounting, and manual entitlement fulfillment. The visual refresh is supporting work, not the monetization core.

The selected design combines these framings while keeping payment integration out of the first implementation.

### 6. Evidence Status

- **UX and feature evidence: medium.** Direct code inspection found a dark/gradient/glass-heavy design, fixed logo watermark, no true image-overlay preview, output forced to PNG, batch download as multiple separate downloads, and no per-image progress/error reporting. The landing page contains unsupported or mismatched claims, including GIF behavior and batch capabilities.
- **Monetization evidence: weak.** Prices and usage quotas are owner-selected hypotheses. No conversion, willingness-to-pay, or support data is available yet.
- **Authentication/storage evidence: strong for feasibility.** Next.js App Router supports route handlers in the same application. Better Auth documents a Prisma adapter and Next.js integration. The user states Prisma/PostgreSQL is already deployed on Vercel, although this checkout does not contain Prisma dependencies or schema.

### 7. Validation Plan

- Confirm the deployed Prisma database, Prisma version, and environment variables match the current repository before schema work.
- Test the full user path: email sign-in, first 10 free exports, manually granted 50-use purchase, and unlimited entitlement.
- Confirm parallel export requests cannot drive a finite quota below zero.
- Confirm failed image exports do not consume a use and repeated requests cannot charge twice for the same export operation.
- Test PNG, JPEG, and WebP exports; confirm animated GIF is clearly rejected or described as unsupported.
- Collect user feedback on whether a use means one successfully exported image; this definition is displayed beside pricing.
- Review account creation and manual payment fulfillment burden after a small pilot.

### 8. Stakeholder Message

“We can keep this lightweight: the existing Next.js app handles auth and quota endpoints, while the existing Prisma/Postgres stores verified accounts and entitlements. Image data stays in the browser. We’ll launch with manual purchase confirmation and measure demand before adding a payment gateway.”

## Requirements and Scope

### Agreed Requirements

- Redesign the complete landing page and `/watermark` workspace.
- Use a light theme, flat color fields, deliberate editorial layout, and restrained animations; remove gradient-heavy and glass effects; honor `prefers-reduced-motion`.
- Preserve Next.js, existing URLs, local image processing, multi-image upload, nine watermark positions, opacity/size/padding controls, remove/clear actions, processing, and downloads.
- Add text watermark and user-uploaded logo watermark options.
- Add live preview over the selected image before processing.
- Offer PNG/JPEG/WebP export, a ZIP for batch results, per-image progress/errors, and clear format validation.
- Do not claim animated GIF support unless it is implemented; for this scope, explain that animated GIF is unsupported.
- Add a real pricing section with:
  - Free: 10 successful image exports per verified account.
  - 10,000₫: 50 additional successful image exports, no expiry.
  - 20,000₫: unlimited usage, no expiry.
- Add email-based account login, preferably passwordless email OTP or magic link.
- Store account, entitlements, and quota in the existing Prisma/PostgreSQL deployment; keep auth/quota API routes in this Next.js repo.
- Count one use per successfully exported image; do not charge failed exports. Batch jobs must report each image separately.
- Images remain client-side. The server receives identity, entitlement, and quota operations only.
- First release assumes manual payment confirmation and manual entitlement granting through existing database tooling; no checkout provider, automated payment webhook, or bespoke admin dashboard.
- Correct Vietnamese encoding and remove unverified usage statistics or misleading capability claims.

### Out of Scope

- Animated GIF frame preservation.
- Separate backend repository/service.
- New database provider or Redis instance.
- Automated payment checkout, webhook fulfillment, refunds, or self-service billing portal.
- Custom admin dashboard.
- Preset marketplace, watermark rotation/tiling, or team collaboration.
- Strong anti-tamper protection against users who modify client-side code.

## Approaches Considered

### A. Browser-only signed keys and local quota

- **Pros:** no auth provider, server, or persistent database work.
- **Cons:** users can reset quota by clearing site data, switch browsers, and bypass checks in client code; no cross-device balance.
- **Decision:** rejected because the user chose email accounts and expects quota associated with an account.

### B. Next.js API + existing Prisma/PostgreSQL + email auth (selected)

- **Pros:** no second backend repo or new database; quota is persistent and account-linked; images remain local; APIs live beside the UI.
- **Cons:** requires auth tables/migrations, a mail delivery provider, and reconciliation of the current deployed Prisma setup with this source checkout. Manual sales fulfillment remains operational work.
- **Decision:** selected. Use Better Auth with the Prisma adapter unless codebase compatibility research identifies a blocker.

### C. External auth plus separate key-value storage

- **Pros:** prebuilt auth UI and key-value persistence can reduce SQL modeling.
- **Cons:** adds multiple providers and secrets despite an existing Postgres database; quota correctness still needs server logic.
- **Decision:** rejected as unnecessary duplication.

## Recommended Architecture

```text
Browser UI ── email auth ──> Better Auth in Next.js Route Handler
     │                                 │
     ├── local image processing        └── Prisma ── existing PostgreSQL
     │                                                     ├── auth users/sessions
     └── successful export → quota API ────────────────────└── entitlements/usage
```

- Better Auth owns email verification and sessions, using its official Prisma adapter.
- The entitlement record is keyed by the immutable auth user ID, not raw email. Store verified email for support and manual purchase matching.
- Finite quota updates must be atomic and conditional (`remainingUses > 0`) so simultaneous exports cannot overdraw a balance.
- Keep the unlimited tier as a plan/entitlement state rather than a large numeric quota.
- Treat manual payment fulfillment as an owner operation: verify the transfer, find the verified account by email, then grant 50 uses or unlimited access using Prisma Studio or an equivalent existing admin workflow.
- Passwordless login still requires a transactional email sender and appropriate domain/configuration.
- Do not expose Prisma credentials or server-only auth secrets to the browser.
- Browser-side quota UI is advisory; all finite-usage authorization must be checked server-side. Since image transformation itself is local and the client is inspectable, determined users can still bypass client restrictions. The quota system is for normal account use, not DRM.

## Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Deployed Prisma setup differs from this source tree. | First phase inspects Vercel variables/schema/version without printing secret values; restore the intended config into the repo before design work. |
| Magic links/OTP do not arrive or are rate-limited. | Select an email provider, configure domain authentication, add resend/error states, and limit send attempts. |
| Concurrent exports overspend a finite balance. | Use an atomic conditional database update or transaction; add concurrency coverage. |
| Client export fails after quota is decremented. | Define a reserve/commit or idempotent usage event flow; only commit on successful output and make retries safe. |
| Manual sales are not granted to the correct account. | Match only verified email, record purchase reference and grant audit fields. |
| Free users create multiple email accounts. | Accept as a low-value launch limitation; consider rate limiting or CAPTCHA only if abuse appears. |
| Payment fees exceed small VND prices. | Keep transfer/manual fulfillment for pilot; evaluate gateway economics before automating checkout. |
| ZIP/browser memory issues on large batches. | Process sequentially or in bounded concurrency, report failures per file, and set a validated batch/file-size limit. |
| Pricing overstates actual capability. | Make “per successfully exported image” visible, omit GIF animation support, and avoid unsupported usage claims. |

## Success Criteria

- Landing and tool pages use the approved light, flat, non-gradient visual direction with responsive layouts and reduced-motion support.
- Existing core controls and actions remain available.
- Users can upload multiple supported images, configure text/logo watermark, see a live preview, and export PNG/JPEG/WebP.
- Batch exports produce one ZIP and per-image success/error states.
- Verified email accounts receive 10 free image exports; a 10,000₫ purchase adds 50 non-expiring uses; a 20,000₫ purchase grants unlimited usage.
- Failed exports do not consume quota; parallel finite-quota requests do not overdraw; duplicate operation retries do not double-charge.
- Image bytes never leave the browser.
- Pricing and format claims match implemented behavior; Vietnamese text renders correctly.

## Dependencies and Next Steps

1. Reconcile this workspace with the Vercel Prisma/PostgreSQL setup; the current checked-out `package.json` and file list do not show Prisma or `schema.prisma`.
2. Confirm the available transactional email sender or select one.
3. Create the implementation plan with phases for repository/database reconciliation, account/quota foundation, watermark workflow, landing/pricing redesign, and validation.
4. Validate quota semantics, atomicity, and manual fulfillment before implementation.

## References

- [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
- [Better Auth Prisma adapter](https://better-auth.com/docs/adapters/prisma)
- [Better Auth Next.js integration](https://better-auth.com/docs/integrations/next)
- [Prisma Postgres on Vercel](https://www.prisma.io/docs/guides/postgres/vercel)
