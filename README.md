# Pocket Paws

A mobile-first INR expense diary for everyday spending and trips. Open **+**, tap an amount and save. The form starts on Expense with the current time. Use the first tag for chart grouping. Select **Trips** and open an active trip to assign new entries automatically. Change the trip inside the entry sheet, or clear the selection in Trips.

## Local setup

Use Node 24, npm and PostgreSQL 17. The existing Compose file provides PostgreSQL. Keep the existing `Backend/.env`. For a fresh checkout, copy `Backend/.env.example` to `Backend/.env` and supply the credentials below. Do not put private credentials in Vite variables.

Run these PowerShell commands from the repository root. Start Docker Desktop first if using Compose. Check that DATABASE_URL points at the intended database before deploying migrations.

```powershell
npm.cmd --prefix Frontend ci
Set-Location Backend
npm.cmd ci
docker compose up -d postgres
npm.cmd run db:generate
npm.cmd run db:deploy
npm.cmd run dev
```

Start the email worker and Vite in **two more terminals**, each from the repository root.

```powershell
npm.cmd --prefix Backend run start:worker
```

```powershell
npm.cmd --prefix Frontend run dev
```

Visit [localhost:5173](http://localhost:5173). Check [API health](http://localhost:3000/health). Keep the same hostname on both ports for cookie sessions. For production, run the backend build followed by `npm start`, run `node dist/workers/start-relay.js` separately in Backend, and serve Frontend/dist with an index.html fallback for client routes. Use HTTPS and same-site origins for the existing secure, SameSite=Lax cookies.

## Supabase

For a hosted Supabase database, skip Docker. Set DATABASE_URL in Backend/.env to the session pooler URL on port 5432. From Backend, run `npm run db:check` before migrations. It fetches the public Supabase root certificate over HTTPS if missing, verifies its format and runs a read-only SELECT 1. If the download fails, save the root certificate from Supabase Database Settings as `Backend/prod-ca-2021.crt`. Provision the same certificate beside package.json on the API, worker and migration hosts. Restart both processes after installing the certificate. Run `npm run db:deploy` only against the intended database.

## Configuration

| Variables | Purpose |
| --- | --- |
| DATABASE_URL | PostgreSQL connection string with credentials matching Compose or your managed database |
| PORT, NODE_ENV, LOG_LEVEL | Default to 3000, development and info |
| CLIENT_URL, CORS_ORIGIN | Frontend origin with no trailing slash. The server uses CLIENT_URL for credentialed requests |
| BETTER_AUTH_URL, BETTER_AUTH_SECRET | API origin and a random secret of at least 32 characters |
| GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | Google sign-in. Register the API origin plus `/api/auth/callback/google` |
| RESEND_API_KEY, RESEND_FROM_EMAIL, RESEND_EMAIL_VERIFICATION_TEMPLATE_ID, RESEND_WEBHOOK_SECRET | Existing Resend settings. The hosted template needs the `verifyUrl` variable. Point webhooks to `/api/webhooks/resend` |
| EMAIL_MAX_ATTEMPTS, BASE_DELAY_MS, MAX_DELAY_MS | Positive integers for worker retries |
| GOOGLE_DRIVE_CLIENT_ID, GOOGLE_DRIVE_CLIENT_SECRET, GOOGLE_DRIVE_REDIRECT_URI | Legacy settings still required by the existing validator. The Drive route files were absent from the working tree, so the router is not mounted |
| VITE_API_URL | Optional Frontend/.env setting. Defaults to http://localhost:3000, without /api |

## Layout

| Directory | Responsibility |
| --- | --- |
| Backend/src/config, middleware, services, workers | Existing sessions, verification, delivery and webhooks |
| Backend/src/prisma, generated/prisma | Schema, incremental SQL migrations and generated client |
| Backend/src/modules | transactions, tags, budgets, trips and analytics. Each owns routes, controller, service, repository and schemas |
| Backend/src/test | Worker tests, finance unit tests and isolated HTTP/database tests |
| Frontend/src/app, components, lib | Routing, responsive navigation, shared controls, API queries, money and date formatting |
| Frontend/src/features | auth, dashboard, transactions, tags, budgets, trips and analytics |
| Frontend/tests | Money and date tests |

## Storage and calculations

The additive migration `20261214182000_expense_tracker` creates Transaction, Tag, TransactionTag, Trip and Budget with ownership links to the existing user. It adds TransactionType and TripStatus enums, positive-amount and date checks, user/date/type/trip indexes, and unique keys for normalized names, ordered tags and per-user submission keys. The auth, email and Drive tables retain their data. Never reset the database to install this migration.

- Amounts are integer paise. The API returns money as decimal strings of **paise** for lossless JSON transport. ₹250.50 is `"25050"`. Inputs accept a positive integer or digit string up to 15 digits.
- Current balance is lifetime income less expenses. Overview also returns net balance within the selected range. Today's spending uses the viewer's calendar independently of that range.
- The API stores occurrence instants in UTC and uses the IANA zone supplied in `X-Time-Zone` (default UTC) for grouping, inclusive date filters and budgets. Dates are YYYY-MM-DD. Send an ISO timestamp with an offset for a custom occurrence time.
- A personal budget counts all expenses in its date range, including trip expenses. A linked budget only counts that trip. Limits never block new entries. Income never increases an allocation.
- Trip totals include all associated transactions, even if entered outside planned dates. Average spending uses elapsed calendar days, capped at the planned end or completion date. Allowance divides the nonnegative remainder by remaining days including today, rounded down to paise. Completed and open-ended trips have no daily allowance.
- Completion retains history. Later edits recalculate the summary. Deleting a trip detaches transactions. Reassign or delete linked budgets first. Deleting a tag preserves entries and promotes the next tag for charts.
- Tag management shows the full total for each matching tag. The overview chart uses the first surviving tag or Untagged so its slices add up to total spending.

## HTTP API

Use the existing Better Auth session cookie on all financial routes. The frontend sends credentials and the device time zone. Send JSON bodies. Validation errors return HTTP 400 with `errors[0].msg`. Missing sessions return 401, absent or inaccessible records 404, and conflicting writes 409.

| Base path | Available methods |
| --- | --- |
| /api/auth, /api/me | Existing Better Auth endpoints and GET session |
| /api/transactions | GET, POST and GET/PATCH/DELETE /:id |
| /api/tags | GET, POST and PATCH/DELETE /:id |
| /api/budgets | GET, POST, GET/PATCH/DELETE /:id and GET /:id/summary |
| /api/trips | GET, POST, GET/PATCH/DELETE /:id, GET /:id/summary and PATCH /:id/complete |
| /api/analytics | GET /overview, /daily, /monthly and /tags |

Send a unique `Idempotency-Key` header for each new transaction. Retry the same payload with the same key. Reusing the key with different values returns 409. The key is retained for the life of that transaction. The web app creates it automatically. A minimal POST to /api/transactions accepts `{"type":"EXPENSE","amount":"25050"}`. Optional fields include title, description, tagIds, tripId and occurredAt.

History supports search, type, comma-separated tagIds (any match), tripId, from, to, minAmount, maxAmount, sortBy (occurredAt, createdAt, amount), sortOrder (asc or desc), page and limit. Pages start at 1 and default to 20 items, capped at 100. Responses include items, page, limit, total and totalPages. Analytics accepts from, to and tripId. Summary and chart queries aggregate in PostgreSQL.

## Verification

Install both packages before linting. The two projects share the ESLint tooling in Frontend. Generated Prisma sources are excluded. Integration tests create a fresh in-memory PGlite instance, apply every SQL migration and exercise Express, Prisma and Better Auth. They never run the real worker or contact a mail provider.

```powershell
foreach ($project in 'Backend','Frontend') {
  npm.cmd --prefix $project run typecheck
  npm.cmd --prefix $project run lint
  npm.cmd --prefix $project test
  npm.cmd --prefix $project run build
}
```

For a deployment, verify the migration against your PostgreSQL instance and test real Google OAuth and Resend credentials in your own environment. The financial rate limiter is in memory per API process.
