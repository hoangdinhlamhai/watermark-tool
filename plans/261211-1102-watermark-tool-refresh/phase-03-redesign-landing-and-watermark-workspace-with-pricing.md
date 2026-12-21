---
phase: 3
title: "Redesign landing and watermark workspace with pricing"
status: completed
priority: P1
dependencies: [1, 2]
---

# Phase 3: Redesign landing and watermark workspace with pricing

## Overview

Integrate the account/quota and image-pipeline contracts into the UI, then replace the generic dark-gradient landing/workbench with the approved light, flat, distinctive design. Depends on Phases 1 and 2.

## Context and Findings

- `app/page.tsx` has a navigation `#pricing` link but no pricing section, unsupported statistics/claims, and an email field that is not submitted.
- `app/watermark/page.tsx` contains the current tool UI and existing controls.
- `app/globals.css` defines dark colors, gradient/floating/pulse/glass effects; no reduced-motion handling.
- `app/layout.tsx` uses `lang="en"`; Vietnamese source text needs a UTF-8 audit.
- Reference: [brainstorm report](../reports/261211-0147-watermark-tool-brainstorm.md).

## Requirements

- Functional: provide upload/drop, text/logo selection, live preview, nine positions, opacity/size/padding, format, batch progress/errors, per-image download, ZIP, remove/clear, login, and quota state.
- Functional: show real pricing at `#pricing`: Free 10 uses/account; 10,000₫ +50 non-expiring uses; 20,000₫ unlimited. Define one use as one final image output Blob generated after an explicit export action and accepted by quota API; previews and ZIP packaging are free.
- Functional: gate every final export/download path behind verified login and authoritative quota acceptance; prompt signed-out users to log in. Allow unmetered live preview before login.
- Functional: initial purchase CTA uses configurable manual purchase instructions/contact. Do not invent bank details or present a fake checkout.
- Non-functional: light flat colors, intentional editorial layout, reduced-motion support, keyboard-accessible upload/dropzone and controls, accurate Vietnamese metadata/copy.
- Non-functional: state clearly that image bytes stay in the browser while auth/quota metadata goes to the app server.

## Architecture

Use the pipeline modules from Phase 2 and the auth/entitlement client contracts from Phase 1. Keep page-specific UI components close to their routes. Establish shared tokens in global CSS; animations are short interaction feedback only and disabled/reduced under `prefers-reduced-motion`. Preserve `/` and `/watermark` URLs.

## Related Code Files

- Modify: `app/page.tsx` — landing narrative, accurate feature claims, pricing section, CTA, remove fake email capture/stats.
- Modify: `app/watermark/page.tsx` — responsive workspace, preview, account/quota controls, file statuses, per-image and ZIP downloads.
- Modify: `app/globals.css` — light flat tokens, typography, focus states, restrained transitions, reduced-motion rules.
- Modify: `app/layout.tsx` — `lang="vi"`, metadata/encoding consistency, required auth/client setup only if needed.
- Create: `app/watermark/components/*` and/or `components/auth/*` — only focused reusable UI needed by the pages.

## Implementation Steps

1. Replace global dark/gradient/glass styling with the approved light palette, typography hierarchy, fine dividers, and responsive spacing. Avoid generic oversized hero/card patterns.
2. Correct Vietnamese copy/encoding, document language, page metadata, feature claims, and remove unsupported usage numbers and unused email capture.
3. Redesign landing with clear product purpose, real workflow preview/explanation, concise features, CTA, and the actual pricing section.
4. Present each pricing unit clearly and include owner-configurable manual purchase instructions; do not hardcode unprovided banking/contact data.
5. Redesign the watermark workspace around image selection/preview and clear settings; preserve current controls and nine-position picker.
6. Integrate verified-email OTP sign-in, current remaining uses/unlimited state, and recoverable quota API failures.
7. Integrate image helpers: live preview, format, per-image status/error, bounded progress, ZIP and individual download. Never consume quota for preview. For an explicit export, authenticate, generate a valid Blob, consume one unit with a cryptographically random user-scoped operation ID, then expose that Blob for download. Keep accepted Blobs available for individual download if ZIP packaging fails.
8. Add restrained animation for upload/preview/process completion and respect `prefers-reduced-motion`; preserve keyboard/focus accessibility.

## Success Criteria

- [x] `/` and `/watermark` retain their URLs and use the light/flat visual system without gradient/glass backgrounds.
- [x] Pricing cards show the exact agreed VND prices and usage, with no invented payment details.
- [x] Email login, quota balance, and exhausted state are understandable and recoverable.
- [x] Signed-out users are prompted to log in before final export; preview remains free; every export path checks server quota.
- [x] Repeated preview changes never consume uses; an explicit final output consumes exactly one use once.
- [x] ZIP packaging failure still leaves per-image downloads available and does not charge for ZIP itself.
- [x] Existing controls plus text/logo watermark, live preview, PNG/JPEG/WebP, per-image progress/errors, and ZIP are reachable.
- [x] Invalid formats and GIF animation are not misrepresented as supported.
- [x] Keyboard users can operate upload/settings/actions; reduced-motion preference disables nonessential movement.
- [x] Page text is valid Vietnamese UTF-8; no unsupported stats/claims remain.
- [x] UI never uploads source or output image bytes.

## Implementation Notes — 2026-12-11

- Rebuilt the landing and workspace using a paper/ink palette, asymmetric layout, real pricing, visible upload/errors, quota display, OTP forms, preview, export formats, and restrained reduced-motion-aware transitions.
- Paid plans are explicitly marked unavailable until an official purchase channel is supplied; no payment address or contact was invented.
- Static UI acceptance was reviewed by the UI-UX agent; full browser/device walkthrough remains in Phase 4.

## Risk Assessment

- Manual payment CTA needs owner-supplied bank/contact instructions before production. Keep it configurable and gate release copy on those details.
- Auth provider errors, unavailable email delivery, or quota API outages must not silently decrement or claim an entitlement.
- Large previews and batches can affect responsiveness; use bounded processing and show explicit limits.
- Client-only transformation is not tamper-proof; do not describe quotas as DRM or image processing as server-side.

