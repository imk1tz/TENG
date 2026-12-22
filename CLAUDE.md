# CLAUDE.md – Life Assistant (working title)

This file is the binding project description for Claude Code. Read it in full before every task. If this file and the code contradict each other, ask instead of guessing.

---

## 1. Vision

A personal **life assistant** as a web app (PWA) for one person. It brings everything that needs attention in daily life into one place:

- **Phase 1 (now):** Finance: capture expenses, categorize them, budgets, a savings goal for university.
- **Later:** read and summarize emails, calendar and reminders, routines and habits, and an AI assistant that answers questions across all areas.

**Core idea:** There is one central **Inbox**. Every module puts things there that need a decision: confirm a transaction, reply to an email, check off a routine. An item stays visible until it is resolved. This must be modular from day one, even while only one module exists.

**User:** exactly one person (single-user), lives in Germany, mainly uses an iPhone. The UI is in English. Multi-user support is not a goal. All data is still protected by `user_id` and Row Level Security.

---

## 2. Tech stack

| Area | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript strict |
| UI | Tailwind CSS, shadcn/ui, mobile-first |
| Database & auth | Supabase (Postgres, magic-link auth, Row Level Security) |
| Hosting | Vercel (incl. Vercel Cron for scheduled jobs) |
| Validation | Zod for every external input |
| Tests | Vitest (logic, parsers), Playwright (a few core flows) |
| PWA | Manifest + service worker, Web Push (iOS 16.4+, home-screen app only) |
| AI (later) | Claude API behind our own abstraction `lib/ai`, never called directly from components |

No other major dependencies without asking first.

---

## 3. Conventions

- **Code, file names, DB columns, UI text:** English. UI text is short and friendly.
- **Money:** always integers in **cents** (`amount_cents`), currency `EUR`. Never calculate with floats. Display with `Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })` (e.g. "12,50 €"), even though the UI text is English.
- **Time:** stored as `timestamptz` (UTC). Display and month boundaries always in `Europe/Berlin`. A "month" is the calendar month in Berlin time.
- **Expenses** are negative amounts, **income** is positive.
- Server logic lives in `lib/`. No business logic in React components.
- Every DB change is an SQL migration in `supabase/migrations/`. Generate types with `supabase gen types`.
- No secrets in code. Everything via `.env.local` (local) or Vercel environment variables. Keep `.env.example` up to date.
- Small, reviewable steps. After every phase: tests green, `pnpm lint` and `pnpm typecheck` clean.

---

## 4. Architecture: modules + central Inbox

```
app/
  (app)/inbox/            # central Inbox (home screen)
  (app)/finance/          # Finance module
  (app)/settings/
  api/ingest/[source]/    # external inputs (e.g. the iPhone Shortcut)
  api/cron/[job]/         # scheduled jobs
lib/
  core/                   # Inbox, notifications, auth helpers, module registry
  modules/
    finance/              # logic, classification, budgets, savings goal
    mail/                 # later
    calendar/             # later
    routines/             # later
  ai/                     # later: Claude integration
supabase/migrations/
tests/
```

### 4.1 Module interface

Each module registers itself in `lib/core/modules.ts` and provides:

```ts
interface AssistantModule {
  id: 'finance' | 'mail' | 'calendar' | 'routines';
  name: string;                          // display name
  inboxItemTypes: InboxItemTypeDef[];    // which Inbox cards it creates + how they render/resolve
  cronJobs?: CronJobDef[];               // scheduled tasks
  ingestSources?: IngestSourceDef[];     // inputs via /api/ingest/[source]
  assistantTools?: AssistantToolDef[];   // later: tools for the AI assistant
}
```

New modules must never require changes to the core, only registration.

### 4.2 Central Inbox

Table `inbox_items`:

| Column | Type | Meaning |
|---|---|---|
| id | uuid | |
| user_id | uuid | RLS |
| module | text | e.g. `finance` |
| type | text | e.g. `transaction.review` |
| ref_id | uuid | reference to the module's object (e.g. a transaction) |
| title | text | e.g. "12,50 € at REWE" |
| status | text | `open`, `done`, `dismissed`, `snoozed` |
| priority | int | 0 normal, 1 important |
| due_at | timestamptz null | for reminders |
| snoozed_until | timestamptz null | |
| created_at / resolved_at | timestamptz | |

Rules:
- An item stays `open` until the user actively resolves it. It never disappears on its own.
- The Inbox is the home screen. At the top is a counter, e.g. "5 things are waiting for you".
- Sort order: priority, then `due_at`, then `created_at`.
- The app icon badge / push notification shows the number of open items.

---

## 5. Phase 1: Finance module (build now)

### 5.1 Data model

**`accounts`:** e.g. "Trade Republic Visa" (card), "HVB Girokonto", "Trade Republic Depot", "Tagesgeld".
Fields: `id, user_id, name, kind ('card'|'checking'|'savings'|'brokerage'), created_at`.

**`categories`:** expense categories with a monthly budget.
Fields: `id, user_id, name, icon, monthly_budget_cents, sort_order, is_savings bool, archived bool`.
Seed categories: Housing, Food & Drinks, Car & Transport, Leisure, Subscriptions, Clothing, Health & Care, Gifts, Savings (`is_savings = true`), Other. Budgets start at 0; the user sets them in Settings.

**`transactions`:**
| Column | Type | Meaning |
|---|---|---|
| id | uuid | |
| user_id | uuid | |
| account_id | uuid null | |
| amount_cents | int | negative = expense |
| merchant_raw | text | as delivered |
| merchant_normalized | text | e.g. "REWE" (uppercase, no branch number) |
| booked_at | timestamptz | |
| source | text | `shortcut`, `csv_hvb`, `pdf_traderepublic`, `manual` |
| status | text | `pending` or `confirmed` |
| category_id | uuid null | confirmed category |
| suggested_category_id | uuid null | classifier suggestion |
| suggestion_confidence | real | 0 to 1 |
| note | text null | |
| dedup_hash | text unique | prevents duplicates |
| raw | jsonb | original payload |

**`category_rules`:** learned rules.
Fields: `id, user_id, match_type ('exact'|'contains'), pattern, category_id, hits int, updated_at`.

**`savings_goals`:**
Fields: `id, user_id, name, target_cents, start_month date, months int, emergency_fund_target_cents, etf_share real, expected_return real`.
Seed: "Studium", target **€35,099**, start **January 2027**, **24 months**, emergency fund target **€4,000**, ETF share **50%**, return assumption **6% p.a.**

**`savings_entries`:** what was actually saved each month.
Fields: `id, user_id, goal_id, month date, amount_cents, source ('manual'|'derived'), note`.

### 5.2 Input from the iPhone Shortcut

The user has an iOS Shortcuts automation that runs when paying with the Trade Republic Visa via Apple Pay (trigger "Wallet" on iOS 26+, "Transaction" on iOS 17–18). It provides **Amount**, **Merchant** and **Current Date**. Instead of sending an email, it will send a request to the app using the **Get Contents of URL** action.

**Endpoint:** `POST /api/ingest/shortcut`

- Header: `Authorization: Bearer <INGEST_TOKEN>`
- Body (JSON):
```json
{ "amount": "12,50 €", "merchant": "REWE Markt GmbH", "card": "Trade Republic Visa", "date": "21.12.2026, 14:16" }
```
- The token is generated in Settings, stored only as a hash in the DB (`ingest_tokens`) and can be revoked.
- **Parse robustly:** the amount may be German or English formatted (`12,50 €`, `€12.50`, `12.5`). The date may arrive in various formats; if missing or unreadable, use the time of receipt. Write a unit test for every variant.
- Apple Pay payments are expenses: always store the amount as negative, even if delivered as positive.
- Flow: validate (Zod) → normalize → `dedup_hash` from amount + merchant + minute → create transaction as `pending` → classify → create `inbox_items` entry of type `transaction.review` → send push.
- Response: `201` with a short confirmation. Duplicate: `200` without a new entry. Errors: `4xx` with a clear message, never stack traces.
- Rate limit: max 60 requests per hour per token.

Write a step-by-step guide in `docs/shortcut-setup.md` for the "Get Contents of URL" action using the English iOS terms: Method POST, Headers, Request Body JSON, fields mapped to the variables Amount, Merchant, Card and Current Date.

### 5.3 Classification

Order in `lib/modules/finance/classify.ts`:

1. **Learned rule, exact:** `merchant_normalized` matches an `exact` rule → suggestion with confidence 0.95.
2. **Learned rule, contains:** a matching `contains` rule → 0.8.
3. **Built-in keyword list** (`classify.keywords.ts`), e.g. REWE, EDEKA, ALDI, LIDL → Food & Drinks; ARAL, SHELL, DB, BVG → Car & Transport; NETFLIX, SPOTIFY → Subscriptions → 0.6.
4. **Later:** AI fallback via `lib/ai` (define the interface now, don't implement it).
5. Otherwise: no suggestion.

**Learning:** When the user confirms a category, create or update an `exact` rule for that merchant (`hits + 1`). If the user deviates from the suggestion, their choice wins.

**Important:** Nothing is confirmed automatically, even at high confidence. Every transaction needs a tap from the user. A later opt-in "auto-confirm on reliable rules" is planned but off by default.

### 5.4 Inbox card "Review transaction"

- Shows amount, merchant, date and the suggested category as a preselected chip.
- Tapping **Confirm** accepts the suggestion. Tapping another category chip selects it and confirms.
- Optional: add a note, split the transaction across two categories, mark as "not an expense" (e.g. an internal transfer).
- After confirming: `status = confirmed`, Inbox item `done`, short feedback such as "Food & Drinks: 112 € left of 300 €".
- Multiple open transactions can be swiped through one after another (card stack).

### 5.5 Budgets

- Only **confirmed** expenses count toward the budget.
- Overview per category: spent / budget / remaining in the current month, as bars. Warning color from 80%, red from 100%.
- Push notice when a category hits 80% and 100% (once each per month).
- Monthly review on the 1st as an Inbox item: "In December you spent X €, Y € under budget."

### 5.6 Savings tracker (university goal)

Same behavior as the existing prototype, but with a real database:

- **Monthly savings rate:** `ceil(target / months)`, with the seed values **€1,463**.
- **Split of each payment:** first fill the emergency fund up to its target, then split the rest by `etf_share` between the **university-start pot (Tagesgeld / savings account)** and the **ETF savings plan**.
- **ETF projection:** monthly `value = value * (1 + expected_return / 12) + contribution`. Always label it in the UI as an **assumption, not a guarantee**.
- Display: progress ring (saved / goal), remaining, status vs. plan (+/− against cumulative plan), projected end value, the three pots as bars, plan-vs-actual chart, monthly list with input field.
- **Input:** manual per month. Additionally suggest the sum of confirmed transactions in the "Savings" category for that month (`source = 'derived'`); the user confirms.
- From month 18, show a hint in the UI: gradually move ETF holdings into the savings account so the university start doesn't depend on a market crash.

### 5.7 Imports (Phase 1b, only once sample files exist)

- **HVB:** CSV export of the checking account. **Trade Republic:** PDF account statement.
- Parsers in `lib/modules/finance/importers/`, each with an anonymized sample file in `tests/fixtures/` and tests.
- **The exact formats are still unknown. Do not guess:** build a parser only once a sample file is in the repo.
- Imported transactions go through the same pipeline (dedup → pending → classify → Inbox). Detect duplicates with Shortcut transactions: same amount to the cent, date ±2 days, similar merchant. Merge them instead of creating a second entry.
- Upload page: choose file → preview ("23 new transactions, 4 duplicates") → import.

---

## 6. Notifications (core)

- Web Push via the service worker. Subscriptions stored in `push_subscriptions`.
- iOS: push only works when the app is added to the home screen. The app shows short instructions for this on first launch.
- Every notification links to the matching Inbox item.
- **Quiet hours:** by default no pushes 22:00–07:00 (configurable). Anything arriving then is sent as one bundle in the morning.
- At most one push per transaction. Multiple transactions within 10 minutes are bundled.

---

## 7. Later modules (prepare for, don't build yet)

The architecture must be able to take these modules without rebuilding the core.

### 7.1 Mail
- Gmail via OAuth, **read-only scope** (`gmail.readonly`) until the user explicitly wants more.
- Inbox types: `mail.reply_needed`, `mail.digest` (daily summary).
- Stores only metadata and an AI summary, not the full email body.
- Replies are only created as drafts, never sent automatically.

### 7.2 Calendar & reminders
- Google Calendar via OAuth. Optionally iCloud via CalDAV.
- Inbox types: `calendar.upcoming` (e.g. 1 hour before), `reminder.due`.
- Custom reminders with `due_at` and recurrence (RRULE).

### 7.3 Habits (built early, on the user's request)
Ported from the user's "Três hábitos" iPhone widget. Logic in `lib/modules/habits/`, page `app/(app)/habits/`, tables `habit_slots`, `habit_counts`, `habit_undo`.
- Exactly **3 habits**, no more. Names come from a fixed list: Creatine, Read, Exercise, Water, Eat, Meditate. No typing; tap the name (or ‹ ›) to cycle through the list, skipping names the other two slots use.
- Tap a habit to add 1 (max 99 a day). It keeps counting past the goal.
- Each habit has a goal (1–20) and its own period: **daily** (resets at midnight) or **weekly** (Monday through today, resets on Monday). Day boundaries in `Europe/Berlin`.
- Done = count ≥ goal, shown with a check icon. Undo reverts the last tap (the last 20 taps are kept).
- Counts are stored per habit name, not per slot, so swapping a habit away and back keeps its counts. Counts older than 130 days are pruned.
- Defaults: Creatine 1×/day, Exercise 3×/week, Water 8×/day.
- History: the last 4 weeks as dots. Daily habit: dot strength = count/goal. Weekly habit: filled if tapped that day at all.
- Look: the app's own light/dark theme, with a blue accent (`--habit`) for bars, outlines and dots.
- Later, optionally: an Inbox type `habit.checkin`, only if the user asks for it.

### 7.4 AI assistant
- Chat page that queries data through the modules' `assistantTools`, e.g. "How much did I spend on food this month?" or "What's on tomorrow?".
- Tools that change something (email draft, create event, confirm transaction) always require user confirmation in the UI.
- No investment or tax advice. For money questions, give facts and options, don't decide.

---

## 8. Security & privacy

- Row Level Security on **every** table: `user_id = auth.uid()`.
- OAuth tokens (later) stored encrypted (pgsodium/Vault, or AES with a key from an environment variable).
- Ingest tokens stored only hashed. The plain token is shown once at creation.
- Never store account numbers, IBANs or card numbers. If imports contain them, strip or mask them before saving.
- Data export (JSON/CSV) and "Delete all data" in Settings.
- Logs never contain amounts, merchants or email contents.

---

## 9. UI guidelines

- Mobile-first, large tap targets (min. 44 px), thumb-friendly: important actions at the bottom.
- Bottom navigation: **Inbox**, **Finance**, **Savings**, **Habits**, **Settings**. Later modules are added here.
- Light and dark mode following the system setting.
- Friendly empty states with a next step, e.g. "No transactions yet. Set up the Shortcut →".
- Numbers large and clear. Amounts always in German format (12,50 €).

---

## 10. Build order

Work through these steps in order. Each step ends with green tests and a short summary of what's done.

1. **Scaffold:** Next.js, Tailwind, shadcn/ui, Supabase connection, magic-link login, PWA manifest, bottom navigation, `.env.example`.
2. **Core:** module registry, `inbox_items`, Inbox page with counter and generic card rendering.
3. **Finance data model:** migrations + seeds (categories, savings goal), RLS, generated types.
4. **Ingest endpoint** for the Shortcut incl. token management, parsing tests, dedup, rate limit. Plus `docs/shortcut-setup.md`.
5. **Classification + Inbox card "Review transaction"** incl. learning from confirmations.
6. **Budgets:** overview, budget settings, warnings.
7. **Savings tracker** with everything from 5.6.
8. **Push notifications** incl. quiet hours and bundling.
9. **Imports** (HVB CSV, Trade Republic PDF) once sample files are available.
10. Then: modules from section 7, each only after checking with the user.

Done out of order on the user's request: the **Habits** module (7.3), with the first migration and the GitHub Action `db-migrate.yml` that applies migrations (needs the secret `SUPABASE_DB_URL`).

---

## 11. Commands

```bash
pnpm dev            # run locally
pnpm test           # Vitest
pnpm test:e2e       # Playwright
pnpm lint
pnpm typecheck
supabase start      # local DB
supabase db reset   # re-apply migrations + seeds
supabase gen types typescript --local > lib/db/types.ts
```

In the cloud sessions there is no Docker: `lib/db/types.ts` is written by hand to match the migrations until the project is linked. Migrations reach the hosted database through the GitHub Action, not by hand.

---

## 12. What Claude Code must not do

- No real credentials, tokens or account data in code, tests or commits.
- No automatic confirmation of transactions, no automatic sending of emails or creating of events without a user action.
- No guessing of import formats without a sample file.
- No new major dependencies or services without asking.
- No investment recommendations in UI text. Returns are always labeled as assumptions.
