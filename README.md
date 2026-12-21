# Senlyzer Watermark

Next.js app for watermarking batches of images in the browser. Image files remain on the device; email authentication, usage operations, and SePay payment events reach the server.

## Develop locally

1. Copy `.env.example` to `.env`. Use the existing PostgreSQL connection and set a random `BETTER_AUTH_SECRET` (at least 32 characters), canonical `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL`, and Google OAuth client credentials.
2. Generate the Prisma client with `npm run db:generate`.
3. Reconcile `prisma/schema.prisma` with the deployed schema and Prisma version before creating a migration. On a preview/staging database, generate and review a migration for the auth, quota, payment-order, and webhook-event models, then deploy that reviewed migration. Do not run `prisma db push` against production.
4. Start the app with `npm run dev`.

## Authentication and usage

Sign in with Google; no email OTP or Resend setup is required. Production requires `BETTER_AUTH_SECRET`, `DATABASE_URL`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET`. Create a Google OAuth Web application client and register `https://watermark-tool-ochre.vercel.app/api/auth/callback/google` as an authorized redirect URI (plus `http://localhost:3000/api/auth/callback/google` for local development). Keep credentials server-only. The usage API and sign-in endpoint have database-backed rate limits.

Each verified account receives 10 initial exports. Basic adds 50 exports for 10,000₫; Pro grants unlimited exports for 20,000₫.

## SePay setup

1. Create a SePay API token under Company Settings → API Access, then configure `SEPAY_API_TOKEN` and `SEPAY_ACCOUNT_NUMBER` in Vercel Production and Preview environments. Keep both server-only. The token is used to verify each webhook transaction with SePay's transaction-details API.
2. In SePay, set the HTTPS webhook URL to `https://<your-domain>/api/webhooks/sepay`, choose No Authentication, JSON payloads, and incoming transfer notifications. Keep the webhook endpoint on HTTPS.
3. Sign in with a verified email, choose a package, and scan its QR from the account section. **Replace the QR's prefilled transfer description with the unique `WM...` order code shown in the app.** Keep the exact amount shown.
4. SePay calls the public webhook. The app does not trust its payload: it looks up the transaction ID through SePay's API using the private API token, then checks the confirmed receiving account, incoming direction, order code, and exact amount before applying the package. Requests are rate-limited by source IP; transaction IDs and order status prevent duplicate grants. The page polls order status and refreshes quota after payment.

The webhook transaction ID is looked up through SePay's API v1 details endpoint because the webhook currently sends numeric IDs. SePay marks API v1 as no longer under active development; if its webhook payload/API ID format changes, migrate the lookup to the corresponding supported API before deployment.

The QR images are `public/qr-vietqr-sepay-basic.png` and `public/qr-vietqr-sepay-pro.png`. Their prefilled descriptions identify the package but not the buyer, so the unique order code is required to match payment to account.

An owner can also manually apply purchases after confirming payment:

```sh
npm run grant:purchase -- user@example.com 50 PAYMENT-REFERENCE
npm run grant:purchase -- user@example.com unlimited PAYMENT-REFERENCE
```

Use a unique payment reference each time. The script is idempotent by reference and rejects a reference previously used for another account or tier. It requires a verified account and should only be run from a trusted machine with database access.

## Image rules

Supported formats are PNG, JPEG, and WebP, with a 20 MB per-file, 200 MB total, 100-file batch limit, and a 40 megapixel decode limit. Animated GIF is rejected. Preview is free. Each accepted final image export consumes one use; ZIP packaging does not. If ZIP packaging fails, accepted images remain available for individual download.

## Database deployment status

The Vercel resource `prisma-postgres-watermark` is connected to Production. Its empty public schema was initialized with `20261221143000_initial` on 2026-12-21. Apply checked-in migrations with `npm run db:migrate:deploy`; do not use `prisma db push` against production.
