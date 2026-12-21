---
phase: 2
title: "Build browser image processing and batch export primitives"
status: completed
priority: P1
dependencies: []
---

# Phase 2: Build browser image processing and batch export primitives

## Overview

Extract a small browser-only image pipeline from the current page so watermark features, output formats, and batch results can be integrated without coupling the implementation to the redesign. This phase can run beside Phase 1.

## Context and Findings

- Current processing is in `app/watermark/page.tsx`, uses Canvas, fixed SVG watermark, and `Promise.all` for the entire batch.
- Output is always PNG, while the downloaded name keeps the source extension. “Download all” triggers separate downloads.
- Animated GIF is accepted but becomes static through Canvas. The agreed scope explicitly excludes GIF animation.
- Reference: [brainstorm report](../reports/261211-0147-watermark-tool-brainstorm.md).

## Requirements

- Functional: text and uploaded-image watermark sources; preserve nine positions, opacity, scale, and padding; produce free live-preview renders and final PNG/JPEG/WebP Blobs through a separate explicit-export path.
- Functional: validate supported MIME/extension and reject animated GIF with clear messaging; preserve meaningful filenames/extensions.
- Functional: bounded batch processing with per-image success/error and progress; create one ZIP from successful outputs.
- Non-functional: process image bytes only in the browser; release object URLs/canvas resources; avoid unbounded Promise fan-out and large memory spikes.

## Architecture

Create a focused `lib/watermark/` module for file validation, preview/final rendering, encoding, batch result types, and ZIP packaging. Keep DOM/Canvas operations browser-only. Preview renders never call quota APIs. Explicit final exports return a Blob with its real MIME type and matching filename extension; the UI integration obtains quota acceptance per final output before presenting its download. ZIP packaging itself does not consume quota. Retain each accepted Blob as an individual download fallback if archive creation fails.

## Related Code Files

- Create: `lib/watermark/types.ts` — supported format, watermark settings, image result/progress contracts.
- Create: `lib/watermark/validate-image.ts` — format/size/count validation.
- Create: `lib/watermark/render-image.ts` — Canvas text/logo overlay and output encoding.
- Create: `lib/watermark/process-batch.ts` — bounded processing and per-image outcome collection.
- Create: `lib/watermark/create-archive.ts` — ZIP successful output Blobs with safe filenames.
- Modify: `package.json`, `package-lock.json` only if a small maintained browser-compatible ZIP library is selected.

## Implementation Steps

1. Define TypeScript contracts for watermark source/settings, accepted file, encoded output, progress, and failure.
2. Enforce supported raster formats, a documented size/count ceiling, and GIF rejection both for picker and drag/drop paths.
3. Render text or a user logo with the existing position/opacity/scale/padding rules; maintain aspect ratio and avoid clipping on smaller images.
4. Support PNG, JPEG, and WebP encoders; define a background color for JPEG because it cannot preserve transparency.
5. Process batches sequentially or with a small bounded concurrency; isolate failures so one bad file does not abort the rest.
6. Add ZIP generation for successful outputs, handling duplicate filenames and empty result sets clearly.
7. Keep preview rendering side-effect-free and unmetered; make final export a distinct explicit action that produces one chargeable Blob per image.
8. Keep this phase independent of React page changes; expose deterministic browser-facing helper APIs for Phase 3 integration.

## Success Criteria

- [x] PNG/JPEG/WebP output MIME and filename extension match the selected format.
- [x] Text and uploaded logos render using nine positions and current opacity/size/padding controls.
- [x] Unsupported/GIF files are rejected with a readable reason.
- [x] A failed image does not stop remaining files; progress/result includes each image.
- [x] ZIP contains successful outputs only, with collision-safe filenames.
- [x] ZIP generation failure preserves each already accepted image Blob for individual download/retry; archive packaging is never charged separately.
- [x] Preview renders are unmetered and cannot create usage operations.
- [x] Processing uses bounded concurrency and browser URLs/resources are cleaned up.
- [x] No image bytes are sent to a server by these helpers.

## Risk Assessment

- Canvas image decode/output may fail for corrupt, huge, or browser-specific files. Return per-image errors and bound size/concurrency.
- JPEG removes alpha. Use an explicit background fill and communicate the behavior in UI.
- ZIP packaging can add bundle weight. Select a maintained browser-compatible package and lazy-load it at download time if practical.
- Browser APIs cannot prove the user saved a file. Define a chargeable export as a valid final Blob accepted by the quota API after an explicit export action; keep that Blob available and retryable even if the browser download action or ZIP creation fails.

