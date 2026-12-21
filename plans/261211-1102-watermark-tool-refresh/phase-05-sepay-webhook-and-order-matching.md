# Phase 5: SePay webhook and order matching

## Goal

Let a verified account create a Basic/Pro order, pay through the supplied static QR, and receive its package only after a matching incoming SePay transfer is confirmed.

## Implementation

- Add `PaymentOrder` and `SePayWebhookEvent` Prisma models.
- Add authenticated, rate-limited order creation and account-scoped status lookup at `/api/payments/sepay/order`.
- Add `POST /api/webhooks/sepay` with SePay API transaction lookup for No Auth webhooks, receiver-account and transfer validation, request throttling, unique transaction handling, and atomic quota grant.
- Display the supplied Basic/Pro QR images, unique order code, amount, copy action, and pending/paid status in the account panel.
- Document required SePay and Vercel configuration.

## Acceptance criteria

- Only a verified signed-in user can create/query their own order.
- Basic is exactly 10,000 VND and adds 50 uses; Pro is exactly 20,000 VND and enables unlimited usage.
- Grant occurs only for an incoming transaction to the configured account with exact amount and one unique order code matching a pending order.
- Unconfirmed transaction IDs, malformed requests, mismatched account/amount, duplicate transaction, or already-paid order never double-grant.
- The transfer description must contain the generated `WM` order code; static QR text alone cannot identify the buyer.
- Webhook responds `{"success":true}` with HTTP 200 for authenticated processed/unmatched events so SePay does not retry permanent mismatches; database failures return 500.

## Deployment dependency

The Prisma schema in this repository has not been reconciled with the live Vercel database. Generate and review a migration against staging before production deployment. Configure `SEPAY_API_TOKEN` and `SEPAY_ACCOUNT_NUMBER` as server-only environment values, then enter `https://<domain>/api/webhooks/sepay` in SePay with No Authentication and JSON incoming-transfer events. The server confirms each event by querying SePay's API v1 transaction-details endpoint; SePay labels API v1 as no longer under active development.
