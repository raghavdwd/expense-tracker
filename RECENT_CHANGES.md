## RECENT CHANGES

### 2026-06-27 — AI Integration (Gemini + Tool Calling)

- **`src/lib/ai.ts`** — New AI service module using `@google/genai` v2.10.0
  - `handleMessage(text, chatId)`: Sends user message to Gemini with 6 tool declarations + handles tool call loop
  - `chatWithAI(messages, chatId)`: Session-based multi-turn chat for dashboard panel
  - `generateSummary(chatId)`: Generates weekly spending summary using current month data
  - Tools: `log_transaction`, `query_monthly_total`, `query_category_breakdown`, `query_budget_status`, `query_recent_transactions`, `query_total_transactions`
  - Uses `gemini-2.0-flash-lite` model for cost efficiency (~$0.03/1M tokens)
  - Max 5 tool call turns before falling back
- **`src/app/api/telegram/webhook/route.ts`** — Rewritten: all non-command messages go to Gemini AI. No more parser routing. Commands (/help, /undo) stay server-side
- **`src/app/api/chat/route.ts`** — New dashboard chat API. POST `{ message, history }` → returns `{ reply }`
- **`src/components/dashboard/ai-chat.tsx`** — Floating chat bubble (bottom-right). Session-based conversation. Keyboard + button send. Thinking indicator
- **`src/components/dashboard/dashboard-home.tsx`** — Added `<AIChat />` component
- **`src/app/api/cron/weekly-summary/route.ts`** — Vercel Cron endpoint for Sunday morning summary push via Telegram
- **`vercel.json`** — Added cron schedule: `0 9 * * 0` (Sundays 9AM)
- **`package.json`** — Added dependency: `@google/genai`
- **`.env.example`** — Added `GEMINI_API_KEY` and `CRON_SECRET`
- **Tests**: Webhook AI tests guarded with `process.env.GEMINI_API_KEY` check. New chat API validation tests

### 2026-06-27 — Section 3: Parser Module

- **Created `src/lib/parser.ts`** — pure fn `parseMessage(text) → ParsedTransaction | null`
  - Amount extraction: handles ₹, Rs, rs, 1.5k, 2l, 2 lakh, 1,250, 500rs formats
  - Category inference: matches keywords from config (first match wins, fallback "other")
  - Income detection: triggers from config (salary, credited, cashback, etc.) → type "income"
  - Note cleaning: removes filler words + amount from note text
- **Tests** (`src/lib/parser.test.ts`): 14 tests, all passing — basic, ₹, Rs, k/lakh/l suffix, income, cashback, null cases, mixed case, 500rs format, filler removal

### 2026-06-27 — Pagination + DB Seed

- **`src/lib/db.ts`** — `getRecentTransactions` now accepts `skip` param; added `getTransactionCount`
- **`src/app/api/dashboard/route.ts`** — supports `?page=N&limit=M` query params, returns paginated `{ transactions, total, page, limit, totalPages }`
- **`src/components/dashboard/recent-transactions.tsx`** — full pagination UI: prev/next buttons, page indicator, loading state, 20 per page. Fetches from `/api/dashboard?page=N`
- **`prisma/seed.ts`** — seeds 160 transactions (current month + 5 months history) + 9 budgets for chat ID
- **`src/app/dashboard/page.tsx`** — added `force-dynamic` so page renders fresh data each request instead of caching at build time
- Seeded DB: `bun run seed`

### 2026-06-27 — Section 8: Tests

- **Parser unit:** 43 tests (all pass) — amount formats (15), income detection (6), category inference (11), note cleaning (3), edge cases (8). Covers all formats from PRD.
- **DB helpers integration:** 9 tests — addTransaction (2), getMonthlyTotal (2), getCategoryTotals (1), undoLast (2), getRecentTransactions (1), getBudgetStatus (1). Auto-skip when PG unreachable.
- **Webhook integration:** 7 tests (highest priority seam) — secret rejection, expense logging, income logging, unknown message, /help, /undo with empty, no-text update. Auto-skip when PG unreachable.
- **Dashboard integration:** 7 tests — fetchDashboardData (5: summary, categories%, dailyBurn, trend, insights), GET /api/dashboard (2: missing chatId, response shape). Auto-skip when PG unreachable.
- All integration tests use `SKIP_DB_TESTS=1` env var to bypass.
- Run: `bun test` (66 total, 43 parser + 23 integration)

### 2026-06-27 — Section 7: Dashboard UI

- **`src/lib/dashboard.ts`** — shared data fetching module (extracted from API route). Used by both RSC and API route. No duplication of aggregation logic.
- **`src/app/dashboard/page.tsx`** — RSC that fetches data from Prisma via `fetchDashboardData`, renders all widgets
- **`src/components/dashboard/`** — 9 client components:
  - `dashboard-home.tsx` — root client wrapper with tab-visibility soft refresh (`visibilitychange` → refetch `/api/dashboard`)
  - `overview-cards.tsx` — 4 cards: total spent, income, savings, budget remaining
  - `budget-progress.tsx` — budget bar with % used + projected month-end
  - `category-donut.tsx` — donut chart (Recharts PieChart) with legend
  - `daily-burn-chart.tsx` — line chart cumulative vs ideal pace
  - `trend-chart.tsx` — 6-month bar chart (Recharts BarChart)
  - `category-budgets.tsx` — per-category progress bars (red when >80%)
  - `recent-transactions.tsx` — list with per-item delete button
  - `insights-panel.tsx` — auto-generated insights from `generateInsights()`
- Styling: dark theme via shadcn CSS vars, card-based layout, responsive grid (2-col on lg), glassmorphism cards
- **Refactored API route** (`src/app/api/dashboard/route.ts`) — now just calls `fetchDashboardData(chatId)`, 5 lines

### 2026-06-27 — Section 6: Dashboard API Routes

- **`src/app/api/dashboard/route.ts`** — `GET /api/dashboard` returns all dashboard data:
  - `summary`: totalExpense, totalIncome, savings, budget (overall)
  - `categories`: category breakdown with percentage for donut chart
  - `dailyBurn`: daily cumulative line data vs ideal pace (padded to full month)
  - `trend`: last 6 months expense totals for trend chart
  - `transactions`: last 20 recent transactions
  - `insights`: auto-generated (biggest category, discretionary spending, food orders, budget alerts, savings rate)
- Scoped to `TELEGRAM_CHAT_ID` env var

### 2026-06-27 — Section 5: Telegram Webhook

- **`src/lib/telegram.ts`** — `sendMessage(chatId, text)` helper using Bot API + HTML parse_mode
- **`src/app/api/telegram/webhook/route.ts`** — POST handler:
  - Verifies `X-Telegram-Bot-Api-Secret-Token` against config
  - Routes commands: `/help`, `/total`, `/undo`, `/budget`
  - Parses natural language msgs via `parseMessage()` → logs via `addTransaction()` → replies with confirmation + month total + remaining budget
- **Fixed `getMonthlyTotal`** in `src/lib/db.ts` — added optional `type` filter ("expense" | "income")

### 2026-06-27 — Section 4: Prisma Schema + DB Helpers

(Completed in Section 1 scaffold alongside Section 4 work — verified all present and correct)
- `prisma/schema.prisma` — Transaction + Budget models with @@unique composite key
- `src/lib/prisma.ts` — PrismaClient singleton with @prisma/adapter-pg, global cache for dev
- `src/lib/db.ts` — 7 helper fns: addTransaction, undoLast, getMonthlyTransactions, getMonthlyTotal, getCategoryTotals, getRecentTransactions, getBudgetStatus. All scoped by telegramChatId

### 2026-06-27 — Section 2: Config Module

- **Created `src/config/index.ts`** — typed config object: currency, monthlyBudget, categoryBudgets, telegramBotToken, telegramWebhookSecret, keywordMap (8 categories), incomeTriggers (8 triggers), fillerWords (12 words)
- **Updated .env** — local PG creds: raghavdwd/raghavdwd
- **Removed docker-compose.yml** — no Docker, direct local PG

### 2026-06-27 — Section 1: Project Scaffold

- **Scaffolded Next.js 16** with App Router, TypeScript strict mode, Tailwind v4
- **Installed deps:** Prisma 7 + @prisma/adapter-pg + pg, Recharts, shadcn/ui v4
- **Prisma schema:** Transaction + Budget models (matching PRD). Client generated to `src/generated/prisma`
- **DB helpers:** `src/lib/db.ts` — addTransaction, undoLast, getMonthlyTransactions, getMonthlyTotal, getCategoryTotals, getRecentTransactions, getBudgetStatus. All scoped by telegramChatId
- **Prisma client singleton:** `src/lib/prisma.ts` with hot-reload-safe global cache
- **Docker Compose:** `docker-compose.yml` — Postgres 17 Alpine on port 5432
- **Config:** `.env`, `.env.local`, `.env.example` with DB URL + Telegram + budget vars
- **Design:** Dark theme (`.dark` on `<html>`), Inter font, shadcn dark mode CSS vars
- **shadcn/ui:** Initialized with base-nova style, lucide icons. Button + utils added
- **Scripts:** dev, build, start, lint, test, db:generate, db:push, db:migrate, db:studio
- **Folder structure:** `src/lib/`, `src/config/`, `src/components/ui/`, `src/components/charts/`, `src/components/layout/`, `src/app/api/telegram/webhook/`, `src/app/dashboard/`
- **Root page redirects** `/` → `/dashboard`
