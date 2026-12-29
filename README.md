# Full-stack Expense Tracker

English | [Türkçe](README.tr.md)

A personal finance application built with **Java Spring Boot, React and PostgreSQL**. Track income and expenses, set monthly category budgets, manage recurring transactions and follow savings goals. The interface, API messages and password recovery emails support **English and Turkish**.

## Features

### Finance workspace

The responsive interface uses horizontal navigation for Overview, Transactions, Wallets, Planning, Reports and Categories. The overview separates the all-time wallet balance from the selected month's net income and expenses. Planning groups budgets, savings goals and recurring transactions. Existing `#wallets`, `#budgets`, `#savings` and `#recurring` links continue to work. English/Turkish and light/dark/system preferences are retained, with reduced-motion support for transitions. Switching sections keeps unfinished form values in memory.

### Financial tools

- Account registration, session-based sign-in and sign-out
- Ownership checks for each account's financial records
- Income and expense creation, editing, deletion, search and category filtering
- Monthly totals, previous-month comparisons and annual charts
- Category budgets with overspending indicators
- Monthly recurring templates with duplicate prevention
- Savings goals with target dates, progress and editable saved totals
- Monthly and annual CSV exports
- Email password recovery with expiring, single-use links
- Persistent language preference, localized dates, numbers and labels

All amounts remain in **TRY (Turkish lira)**. Changing the language does not convert currencies or translate user-entered descriptions, category names or goals.

## Stack and architecture

Java 17 · Spring Boot 4.1 · Spring Security · Spring Data JPA · React 19 · Vite 7 · PostgreSQL 18 · Flyway · Docker Compose

```text
React components → API client → controllers → services → repositories → PostgreSQL
                                              ↘ DTOs / entities
```

Controllers handle HTTP requests, services enforce business rules, and repositories handle persistence. Password recovery also uses Spring JDBC for atomic token consumption and account locking.

## Run with Docker

```bash
docker compose up --build
```

Open **http://localhost:5173**. The API runs at **http://localhost:8080/api**. Data persists in a Docker volume. Stop with Ctrl+C and `docker compose down`.

## Run without Docker

Install Java 17+, Maven 3.6.3+, a Node.js version supported by Vite 7 and PostgreSQL 18. Create a database and application user, or configure an existing database using the environment variables below.

| Variable | Local default |
| --- | --- |
| DB_URL | jdbc:postgresql://localhost:5432/expense_tracker |
| DB_USER | expense_user |
| DB_PASSWORD | expense_password |
| SERVER_PORT | 8080 |
| SERVER_ADDRESS | 127.0.0.1 |

For a fresh local database, an administrator can run:

```sql
CREATE USER expense_user WITH PASSWORD 'expense_password';
CREATE DATABASE expense_tracker OWNER expense_user;
```

These default credentials are for local development. Start the backend:

```bash
cd backend
mvn spring-boot:run
```

In a second terminal, start the frontend:

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. The frontend proxies API requests to port 8080. To preview a production build:

```bash
npm run build -- --configLoader runner
npm run preview -- --configLoader runner --port 4173
```

Keep the backend running while using the frontend.

## Accounts and existing data

Flyway updates the schema on startup. The first real account registered adopts legacy financial data; later accounts receive their own default categories. This migration is intended for a local, single-owner installation: register the intended owner before exposing the application.

Passwords are hashed with BCrypt. Sessions use HttpOnly, SameSite cookies and mutations require a CSRF token. Each account sees only its own records. Resetting a password invalidates previous sessions on their next request.

## English and Turkish

Use **Language / Dil** at the top of the page. Switching languages preserves the session and form drafts. The preference is saved in browser local storage. Turkish browsers start in Turkish; other languages start in English.

- The frontend sends `Accept-Language: en` or `tr` with API requests.
- The server falls back to Turkish when no supported language is requested.
- Recovery emails use the request language; the link selects that language on the reset screen.
- New default categories use the registration language. Existing names remain unchanged.
- CSV exports use translated headers, localized amounts and semicolons in both languages. Dates use DD.MM.YYYY in Turkish and YYYY-MM-DD in English.
- Native date/month picker controls may follow the browser or operating system language; report labels and exported dates follow the selected app language.
- Frontend translations are in `frontend/src/locales/en.json`, keyed by the original Turkish copy. Backend messages are in `config/Messages.java`.

## Password recovery email

Delivery is **disabled by default**. Configure an SMTP provider and restart the backend:

| Variable | Value |
| --- | --- |
| PASSWORD_RESET_ENABLED | true |
| PASSWORD_RESET_BASE_URL | http://localhost:4173/ for preview; http://localhost:5173/ for development |
| PASSWORD_RESET_FROM | Sender email address |
| SMTP_HOST | Provider host, e.g. smtp.gmail.com |
| SMTP_PORT | 587 by default |
| SMTP_USERNAME / SMTP_PASSWORD | Sender account and application password |
| SMTP_AUTH / SMTP_STARTTLS | true |

For Gmail, the sender and application password must belong to the same Google account. Supply credentials through environment variables; never commit them. Compose reads the ignored root `.env` file; direct Maven execution requires environment variables to be set separately. Use HTTPS when hosted; HTTP reset URLs are allowed only on localhost.

Links expire after 30 minutes and are single-use. Only token hashes are stored. New links replace old ones. Responses do not disclose whether an email is registered. Delivery uses a bounded in-memory queue; queued requests can be lost on restart. Failed deliveries revoke the token and log a safe code such as `SMTP_AUTH_REJECTED`, without passwords, links or recipients. Connection/read/write timeouts are 5 seconds. See [Spring Boot mail configuration](https://docs.spring.io/spring-boot/reference/io/email.html).

Per-process limits: 10 link requests per IP, 3 per address and 30 reset attempts per IP per 15 minutes. Limits reset on restart. Multiple instances need shared rate limiting; requests behind a local proxy can share an IP limit.

## API overview

| Action | Route |
| --- | --- |
| CSRF token | GET /api/auth/csrf |
| Register, sign in, sign out | POST /api/auth/register, /api/auth/login, /api/auth/logout |
| Current account | GET /api/auth/me |
| Request reset link | POST /api/auth/forgot-password |
| Set new password | POST /api/auth/reset-password |
| Categories | GET/POST /api/categories; PUT/DELETE /api/categories/{id} |
| Transactions | GET/POST /api/expenses; PUT/DELETE /api/expenses/{id} |
| Monthly summary | GET /api/expenses/summary?month=2026-11 |
| Annual summary | GET /api/expenses/annual-summary?year=2026 |
| Budgets | GET /api/budgets?month=2026-11 |
| Set/remove budget | PUT/DELETE /api/budgets/{categoryId}?month=2026-11 |
| Recurring templates | GET/POST /api/recurring-transactions; PUT/DELETE /api/recurring-transactions/{id} |
| Apply templates | POST /api/recurring-transactions/apply?month=2026-11 |
| Savings goals | GET/POST /api/savings-goals; PUT/DELETE /api/savings-goals/{id} |

Mutations require the token from `GET /api/auth/csrf` in the `X-XSRF-TOKEN` header, with session cookies. The React client handles this automatically.

Example transaction:

```json
{
  "type": "EXPENSE",
  "amount": 250.50,
  "description": "Groceries",
  "expenseDate": "2026-11-05",
  "categoryId": 1
}
```

Use a category ID owned by the signed-in account. Savings updates require the latest `version` returned by the API; stale edits return 409.

## Behavior and scope

### Validation

Run `node --test src/i18n.test.js` from `frontend` to check translation placeholders, language persistence, user-text preservation and CSV output in both languages. The production frontend build and isolated PostgreSQL/SMTP checks cover EN/TR API responses, validation, default categories and recovery email language. The interface was also checked for language switching without losing a form draft.

Recurring templates are applied manually, not by a scheduler. The same template cannot create duplicate transactions for a month. Days beyond month-end use the last day. Deleting a template preserves previously generated transactions.

Savings totals are entered manually; they do not move money or change financial records. Goals span all months and can be exceeded.

This is a local portfolio project. Before public deployment, configure HTTPS, strong database credentials, verified email ownership, login rate limits, shared reset limits, reliable email delivery and operational monitoring.


Appearance supports Light, Dark and System modes next to the language selector. The preference is saved in the browser; System follows device changes automatically.

## CSV import

Use **Import CSV** to preview and select transactions before saving. UTF-8 files up to 1 MB and 500 rows are supported, with semicolon or comma delimiters and Turkish or English monthly-export headers. Download a sample in the app. Annual summary exports and XLSX workbooks are not supported.

Amounts must be positive, with up to two decimal places and no thousands separators. Dates accept `YYYY-MM-DD` or `DD.MM.YYYY`. Match unknown categories to existing ones. Records use their file dates, regardless of the month displayed. Spreadsheet-protection apostrophes are retained as text.

Exact matches of type, amount, trimmed description, date and category are skipped in preview and on the server. The selected batch is validated atomically with category ownership checks; a failure rolls everything back. Imports for the same account are serialized to handle retries and concurrent submissions. Identical legitimate transactions can still be entered manually.

The authenticated, CSRF-protected `POST /api/expenses/import` accepts `{ "rows": [<ExpenseRequest>] }` (1–500 rows) and returns `{ "imported": 1, "skipped": 0 }`.

Frontend regression checks: `node --test src/i18n.test.js src/theme.test.js src/utils/importCsv.test.js` from `frontend`.

## Wallets (first phase)

Create named cash/bank wallets with a non-negative opening balance. Balances include opening funds plus income minus expenses across **all recorded dates**, including future dates. Opening funds do not contribute to monthly income or annual reports. Existing records migrate to a per-user General account without changing their amounts or dates. The legacy-account adoption path transfers wallets together with categories.

Choose a wallet when creating or editing a transaction. CSV imports use a selected destination wallet; duplicate detection includes that wallet. Existing five-column CSV exports do not preserve wallet assignments; select the intended wallet when importing. Recurring transactions use the wallet selected in their template. Savings goals remain independent of wallet balances. Wallet editing and deletion are not included yet.

`GET /api/wallets` lists the signed-in user's balances. `POST /api/wallets` accepts `{ "name": "Cash", "openingBalance": 100 }`. Expense requests accept optional `walletId`: omitted IDs use General account for creation and preserve the wallet for updates. Foreign wallet IDs are rejected. Migration V7 is additive; back up your database before upgrading.


## Wallet transfers

Record a transfer between two wallets you own, with an amount, date and optional note. This is bookkeeping only, not a bank payment. One atomic transfer record subtracts from the source and adds to the destination; it never changes income, expense, budget or annual totals. History is shown under Wallets, separately from transactions and CSV exports. Negative wallet balances are allowed for incomplete historical records. All dates, including future dates, contribute to wallet balances. Correct a mistaken transfer by recording an opposite transfer; editing/deleting transfers is not supported yet.

V8 adds a transfer table without rewriting existing records. `GET /api/wallet-transfers` returns only the signed-in user's history. `POST /api/wallet-transfers` accepts `sourceWalletId`, `destinationWalletId`, `amount` (0.01–9999999999.99, at most two decimal places), `transferDate` (1900–9999), `description` (up to 200 characters, may be empty), and a UUID `requestId`. The same request ID and payload returns the original transfer on retry; reusing it with different details returns 409. Both wallets must belong to the caller and must differ. Session authentication and CSRF protection apply.

Integration check (Python standard library): start the backend against a **disposable database/schema**, then run `python tests/wallet_transfers.py http://127.0.0.1:18080`. The script creates two synthetic users and verifies ownership, validation, balance conservation, unchanged reports, and concurrent retry protection. Never run it against a production database.


## Wallets for recurring transactions

Recurring templates now store a wallet. V9 assigns existing templates to their owner's General account without changing previously generated transactions. Creating a template without `walletId` uses General account; updating without it preserves the current wallet. Explicit IDs must belong to the signed-in user. Applying one or all templates uses each selected wallet. Changing the template wallet never moves past transactions and does not bypass the once-per-month guard.


## Wallet details and statements

Open **Activity and statement** on a wallet. The read-only, owner-scoped `GET /api/wallets/{id}/statement` merges transactions and incoming/outgoing transfers in date order. Optional `from`/`to` dates are inclusive (1900–9999); `type` accepts ALL, INCOME, EXPENSE, TRANSFER_IN or TRANSFER_OUT; `search` matches descriptions (up to 200 characters). Without date bounds, future-dated records are included.

Opening period balance includes the wallet opening amount and all movements before `from`. Closing balance and money in/out cover the entire date range, including transfers. Type/search filters narrow only the rows, never the actual running balance or date-range totals. On the same date, transactions precede transfers, then IDs ascend; this is a deterministic accounting display, not an intraday timestamp. Editing/deleting source records changes the recalculated statement. Statements use a repeatable-read snapshot and do not mutate data.

CSV exports include applied filters, totals and all matching rows; user text is escaped against spreadsheet formulas. They are statement reports, not import files. **PDF / Print** opens the browser's print dialog: choose **Save as PDF** for a dedicated landscape statement with repeated table headers, including every matching row. The print layout excludes the dashboard and account email. PDF is generated locally by the browser without uploading data.

Checks: `node --test src/utils/statementExport.test.js` in frontend; `python tests/wallet_statements.py http://127.0.0.1:18080` against a disposable test database/schema only (creates synthetic users and records). No database migration is needed for this feature.
