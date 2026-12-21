# CHUNKi Special Orders

Development branch: `feature/special-orders`, based on `operations-app`.
This feature is not deployed to production. It is mounted only in the standalone
Operations process. The public website, existing employee tools, checkout, production
inventory and catering flows retain their existing behavior.

## Implemented

- Shared custom, catering and holiday order records for Milford and Nashua.
- Employee entry, assignment, customer/design details, private notes and search.
- Manager quotes, Square payment links and scheduled pickup orders.
- Verified Square completed payments confirm orders; signed Square webhooks
  refresh payment and fulfillment. Manual reconciliation is also available.
- Workflow: inquiry → quoted → confirmed → production → ready → fulfilled.
  Unlinked inquiries/quotes may be cancelled by managers. Once linked, resolve
  cancellation/refunds in Square. Refunds/cancellations are flagged for manager
  review and excluded from the production calendar; they do not restock inventory.
- Pickup calendar in America/New_York, with status/date/shop filters.
- In-app inquiry, awaiting-payment and ready counts, refreshed every 30 seconds
  while viewing the list. No customer or staff emails/SMS are sent by this feature.
- Employee/manager permissions scoped by shop. Existing owner permissions for
  inventory and CMS are unchanged. Employees use `/admin/special-orders` directly.
- Transactional revision and activity history, with idempotent creation and
  optimistic locking to prevent one employee overwriting another employee's work.
- Optional public quote request page at `/special-orders/request` on the
  Operations origin. It submits inquiries only, never accepts customer prices or
  marks orders paid. Public website navigation is not modified.

## Test configuration, before any production rollout

1. Use an isolated test Supabase project and Square Sandbox credentials. Apply
   `supabase/setup/special-orders.sql` there only. The migration creates new tables
   and a service-role-only RPC; it has no changes to existing tables.
2. Configure normal Operations Supabase settings and server-only Square credentials.
   Set `SQUARE_ENV=sandbox`; configure each shop's Sandbox location ID. Both shops
   may receive inquiries, but a payment link requires a configured Square location.
3. Build with `NEXT_PUBLIC_OPERATIONS_APP=true` and
   `NEXT_PUBLIC_SPECIAL_ORDERS_ENABLED=true`. Set `SPECIAL_ORDERS_ENABLED=true`
   on the Operations server. These flags default to disabled.
4. Optional intake requires both build flag `NEXT_PUBLIC_SPECIAL_ORDERS_INTAKE=true`
   and server flag `SPECIAL_ORDERS_PUBLIC_INTAKE=true`. Keep both disabled until
   reviewed. The form states that a request is not a confirmed order. Add a public
   website link only in a separately reviewed change. The API limits intake to
   five attempts/IP/hour per server process, with bounded memory. On a reverse
   proxy this conservatively shares the proxy's budget; distributed rate limiting
   and trusted proxy configuration are required before wider public promotion.
5. Provision existing staff accounts through Supabase Auth admin tooling. Set
   **app_metadata**, never user_metadata: `special_orders_role` = `employee` or
   `manager`, and `special_orders_locations` = `["milford"]`, `["nashua"]` or both.
   Owners continue to use `site_admin: true`. Do not give staff owner access.
   Role provisioning is an administrative setup step; this feature does not invite
   accounts, send password emails or grant access through a self-service form.
6. Optional signed Square updates require server-only
   `SPECIAL_ORDERS_SQUARE_WEBHOOK_KEY` and the exact HTTPS
   `SPECIAL_ORDERS_SQUARE_WEBHOOK_URL`, ending in
   `/api/special-orders/square-webhook`. Subscribe the test application to
   `payment.created`, `payment.updated`, `order.updated`,
   `order.fulfillment.updated`, `refund.created`, and `refund.updated`.
   The SDK checks the signature against the original request bytes and configured
   URL. Incoming values are hints only: the server rereads Square orders/payments.
   Duplicate event IDs do not create duplicate activity entries. Storage failures
   are not acknowledged as successful, allowing Square to retry.

## Verification and release gates

Run `npm test`, `npm run test:special-orders`, and
`NEXT_PUBLIC_SPECIAL_ORDERS_ENABLED=true NEXT_PUBLIC_SPECIAL_ORDERS_INTAKE=true npm run build:operations`.
Also run the normal `npm run build` to check storefront compatibility.
PGlite tests execute the actual SQL against a local PostgreSQL engine, including
RLS privileges, transaction rollback, duplicate requests and stale revisions.
API tests use isolated stores and mocked Square; no live payment is created.

Before production: verify owner and two shop-scoped employee logins in a test
deployment, submit a website inquiry, edit from two sessions, issue and pay a
Square Sandbox link, and check pickup visibility in the Sandbox Square Dashboard
and signed webhook confirmation. Run production/ready/pickup and refund review
there. Square Sandbox does not support the actual Square POS application, so a
register visibility check is a separate, explicitly approved production acceptance
step after the Sandbox checks pass; never send Sandbox orders to the live register. Verify the existing
inventory/bake planner and weekly flavor editor with the owner. These external
acceptance checks are not replaced by unit tests or a successful build.

## Operational limits

- Final quote is in USD cents and includes any tax. This does not calculate tax,
  issue tax advice, accept deposits or collect card details. Full payment is
  required before production; no deposit policy was inferred.
- Quote/contact/pickup/design are locked after payment link creation so the
  Operations record cannot diverge from the amount or pickup shown in Square.
  A failed/unknown Square response leaves a durable creation reservation; reload
  and retry the same link action. It uses the same Square idempotency key.
- Ready orders are fulfilled in Square POS. Sync/webhooks copy completed pickup
  into Operations. This feature never fabricates a POS fulfillment or adjusts
  production inventory. Special order flavor quantities remain in instructions;
  staff plan them through the dedicated calendar rather than automatic stock math.
- Linked cancellations, quote replacement and refund resolution are deliberately
  held for manager review in Square. No refund or payment-link deletion is issued
  automatically. Review records remain visible in the order list.
- Lists stop with a clear error above 1,000 shop orders rather than silently
  omitting orders. Add indexed date pagination before reaching that threshold.
- Staff/customer message delivery, attachments, role-management UI and automatic
  imports of pre-existing catering/holiday purchases are not implemented here.
  Existing checkout records are not retroactively converted into Special Orders.

No production migration, feature flag, webhook registration, service setting or
live account permission has been changed by this development work.

Private test hosting requires a separate Supabase database and Sandbox-only Square
credentials. Never copy production service-role credentials, customer data or
Square access tokens into the test service. Square Sandbox limitations:
https://developer.squareup.com/docs/devtools/sandbox/overview

## Isolated hosted test setup (December 9, 2026)

- Supabase project: `chunki-special-orders-test` (`upyoqnwtfghrtbmootbi`),
  organization Chunki Chip, region us-east-2. Provider quoted $0/month.
- Applied the Special Orders migration to this test database only. Remote checks
  verified RLS/private privileges, atomic save/history, and idempotent replay.
  The disposable integration test ran in a rolled-back transaction. Security,
  performance and health advisors returned no warning/critical issues.
- Render service: `chunki-special-orders-test` (`srv-dccq0it6e07s73fgbro0`),
  confirmed My Workspace, region Ohio, free compute plan.
- Repository branch: `feature/special-orders`; auto-deploy is off. Build command:
  `npm ci --include=dev && npm run test:special-orders && npm run build:operations`.
- Initial build: `dep-dccq0j56e07s73fgbsj0`, commit `39e446f`.
- Test publishable Supabase configuration is set. The test server key is still
  required; the Supabase connector exposes only publishable/anon keys. The
  Supabase Dashboard browser is at sign-in for secure continuation.
- `SQUARE_ENV=sandbox`; no Square token or location is configured yet.
- Public inquiry intake remains disabled until the server connection is ready.
- Do not treat resource creation or build startup as a working test deployment.
  Verify the deploy reaches live, then verify its health and signed-in workflow.
- No production credentials or customer data were copied.
