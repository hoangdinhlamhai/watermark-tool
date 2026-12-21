---
phase: 4
title: "Validate the integrated account and watermark experience"
status: in-progress
priority: P1
dependencies: [3]
---

# Phase 4: Validate the integrated account and watermark experience

## Overview

Run the agreed acceptance walkthrough across accounts, quotas, image formats, batch failure handling, accessibility, and deployment configuration. SePay order acceptance is implemented in Phase 5 and requires a live staging walkthrough.

## Context Links

- Plan overview: [plan.md](./plan.md)
- Brainstorm decisions: [report](../reports/261211-0147-watermark-tool-brainstorm.md)
- Related phase contracts: [Phase 1](./phase-01-reconcile-prisma-and-build-email-auth-and-quota-api.md), [Phase 2](./phase-02-build-browser-image-processing-and-batch-export-primitives.md), [Phase 3](./phase-03-redesign-landing-and-watermark-workspace-with-pricing.md)

## Requirements

- Functional: validate account creation/login, manual entitlement grants, quota consumption/refusal, and recovery paths.
- Functional: validate preview, individual export, batch ZIP, one-file failure isolation, format validation, and URL cleanup.
- Non-functional: confirm image privacy, responsive/accessibility behavior, reduced motion, and deployment-secret handling.

## Architecture

No new subsystem. Exercise the integrated browser → Next.js auth/quota route → existing Prisma/Postgres flow. Compare UI state with authoritative account entitlement. Images remain entirely within browser APIs.

## Related Code Files

- Validation only: `app/api/auth/[...all]/route.ts`, `app/api/usage/route.ts`, Prisma schema/client, `app/page.tsx`, `app/watermark/page.tsx`, `app/globals.css`, `app/layout.tsx`.
- No production code changes are planned in this phase unless acceptance reveals an implementation defect; return defects to their owning phase.

## Implementation Steps

1. Confirm the correct Vercel Preview/Production database variables and run the planned migration procedure against the intended environment; never expose variable values.
2. Walk through new verified email login, sign-out/sign-in, expired/invalid OTP, delivery failure, resend cooldown, and per-address/source attempt limits.
3. Verify initial 10 free uses; grant +50, verify balance and non-expiry; grant unlimited and verify no finite decrement.
4. Confirm anonymous users can preview but cannot export; login is required before every final download path. Change settings repeatedly and confirm preview never consumes quota.
5. Consume all remaining test uses; confirm exhaustion. Exercise parallel requests, cross-account operation IDs, and repeated same-account operation IDs to confirm no overdraw/bypass/double-charge.
6. Force image decode/encode failures and quota API failure; confirm failed outputs are not charged and retry/download messaging is clear.
7. Validate PNG/JPEG/WebP MIME/name, GIF rejection, ZIP contents, duplicate filenames, partial batch failure, progress, and large-file limits. Force ZIP creation failure and confirm accepted per-image Blobs remain individually downloadable.
8. Apply the same manual purchase grant reference twice; verify the second attempt does not add quota again.
9. Check desktop/mobile layouts, keyboard-only upload/settings/actions, focus visibility, contrast, and reduced-motion behavior.
10. Confirm network inspection shows no image bytes sent to server; review landing claims, pricing unit labels, and Vietnamese text.
11. Run applicable repo quality commands during implementation handoff (`npm run lint`, `npm run build`) and record results; do not treat this planning step as a test run.
12. Confirm the purchase CTA opens the SePay order flow and the unique transfer-code instruction is clear.

## Success Criteria

- [ ] All account, quota, grant, exhausted, retry, and unlimited scenarios behave as defined.
- [ ] OTP cooldown and attempt limits work before authentication.
- [ ] Preview is free; anonymous final export is blocked; verified export consumes one use exactly once.
- [ ] Repeated grants/operation IDs do not duplicate quota changes; parallel use cannot overdraw.
- [ ] No finite account balance becomes negative; a retry is charged at most once.
- [ ] Failed image outputs are not billed; ZIP only contains successful results; ZIP failure preserves per-image downloads.
- [ ] No image data leaves the browser.
- [ ] Responsive, keyboard, focus, and reduced-motion walkthrough passes.
- [x] Lint/build results are recorded by implementation owner; no public payment CTA contains invented instructions.
- [x] Lint and production build pass; `npx prisma validate` passes against the proposed schema.
- [x] Paid pricing links to SePay order creation and explains the unique transfer-code requirement.

## Validation Notes — 2026-12-11

- Ran `npm run lint`, `npm run build` with an ephemeral build-only auth secret, and `npx prisma validate` with a placeholder database URL. All passed.
- No automated tests were added or run. The requested browser acceptance walkthrough, live email delivery, quota transactions/grants, responsive device check, and staging migration remain unverified because the deployed schema, credentials, email sender, and payment channel are unavailable.

## Risk Assessment

- Production migration mistakes can affect live data. Use a preview DB/deployment first and keep rollback/export procedures available.
- Email sender delivery and staging database migration still need live verification before launch.
- SePay No Auth setup depends on a server-only API token for transaction lookup and the correct receiving account number in deployment settings.
- Weak client clock/storage must not define quota. Database state is authoritative for usage.

