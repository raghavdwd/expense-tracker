# Monthly Expense Tracker — PRD

## Problem Statement

Tracking personal expenses is tedious. Existing apps require opening a dashboard, filling forms, selecting categories, and tapping through multiple screens. This friction causes people to stop tracking after a few days. The user needs a zero-friction system: send a quick Telegram message like "spent 500 on ola" and have the expense logged instantly with a clear dashboard to review later.

## Solution

A personal monthly expense tracker controlled entirely via Telegram messages. The user sends natural language messages to a Telegram bot, which parses them, categorizes them, stores them in PostgreSQL, and replies with confirmation + budget status. A beautiful dark-themed web dashboard built with Next.js shows real-time spending analytics, charts, and insights.

## User Stories

1. As a user, I want to send a plain English message like "spent 500 on ola" to a Telegram bot, so that the expense is logged without opening any app or form.
2. As a user, I want the bot to automatically detect the category (e.g., "ola" → Travel), so that I don't need to manually categorize each expense.
3. As a user, I want the bot to understand various amount formats (1.5k, ₹500, Rs 500, 500rs, 2l, 2 lakh, 1,250), so that I can write amounts naturally.
4. As a user, I want the bot to detect income automatically from keywords (salary, credited, received, cashback, refund), so that income entries are typed correctly without extra effort.
5. As a user, I want the bot to reply with a confirmation showing the amount, category, current month's spending, and remaining budget, so that I know the transaction was logged correctly.
6. As a user, I want to send `/total` to the bot to get my current month's spending summary.
7. As a user, I want to send `/undo` to the bot to delete my last transaction in case I made a mistake.
8. As a user, I want to send `/budget` to the bot to check my remaining monthly budget.
9. As a user, I want to send `/help` to see available commands and examples.
10. As a user, I want to see a dark financial dashboard with an overview of total spent, total income, savings, budget used, and remaining budget.
11. As a user, I want to see a monthly budget progress bar with percentage used and projected month-end spending.
12. As a user, I want to see a donut chart breaking down my spending by category.
13. As a user, I want to see a daily burn line chart comparing cumulative spending against an ideal spending pace.
14. As a user, I want to see a monthly trend chart showing spending over the last 6 months.
15. As a user, I want to see category-level budgets with progress bars that turn red when exceeded.
16. As a user, I want to see my recent transactions in a list and delete the latest one.
17. As a user, I want the dashboard to auto-generate spending insights (biggest category, discretionary spending total, food order frequency, categories exceeding budget, month-over-month change, on-track prediction).
18. As a user, I want the dashboard to be responsive and work great on both mobile and desktop.
19. As a user, I want the dashboard to refresh data when I switch back to the browser tab.
20. As a user, I want configurable keyword-to-category mappings so that I can add new keywords without code changes.
21. As a user, I want to set a monthly budget and per-category budgets via configuration.
22. As a user, I want the parser to produce clean notes by removing filler words, so that transaction notes are readable.

## Implementation Decisions

### Tech Stack
- **Runtime:** Bun (package manager, test runner, script runner)
- **Framework:** Next.js (App Router) with TypeScript — strict mode
- **Database:** PostgreSQL with Prisma ORM
- **Styling:** Tailwind CSS + a component library (e.g., shadcn/ui or Radix) + Inter font
- **Charts:** Recharts
- **Telegram:** Telegram Bot API via webhooks
- **Design inspiration:** Linear App aesthetic — clean dark UI, ample whitespace, subtle glassmorphism, no fluffy pastels
- **Deployment:** Vercel

### Architecture
- **Parser module** — pure function, no I/O, single importable function `parseMessage(text: string) -> ParsedTransaction | null`. Configurable keyword-to-category mappings defined as a JSON/config object. Handles all amount formats, income detection, category mapping, and filler-word removal.
- **Database helpers module** — wraps Prisma client with functions: `addTransaction`, `undoLast`, `getMonthlyTransactions`, `getMonthlyTotal`, `getCategoryTotals`, `getRecentTransactions`, `getBudgetStatus`. All scoped to a `telegramChatId`.
- **Telegram webhook** — `POST /api/telegram/webhook` receives updates, parses message text, routes commands (/, /help, /total, /undo, /budget), logs transactions, formats and sends reply via Telegram Bot API.
- **Dashboard API routes** — Server-side data fetching for the dashboard: aggregated stats, chart data, insights, recent transactions. These routes are consumed by React Server Components where possible.
- **Configuration** — Environment-backed config file: `CURRENCY`, `MONTHLY_BUDGET`, `CATEGORY_BUDGETS`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`. Never exposed to the frontend.

### Parser Design
The parser is a pure function with configurable mappings:

```
Keyword mapping shape:
{
  travel: ["ola", "uber", "metro", "train", "bus", "flight"],
  food: ["swiggy", "zomato", "chai", "coffee", "restaurant", "pizza"],
  groceries: ["blinkit", "zepto", "bigbasket"],
  luxuries: ["netflix", "gym", "movie", "shopping"],
  investments: ["sip", "etf", "stocks", "mutual fund"],
  ...
}

Income triggers: ["salary", "credited", "received", "cashback", "refund", "income"]

Amount regex: matches ₹, Rs, rs, k, K, l, L, lakh, commas, numbers
```

### Schema

```prisma
model Transaction {
  id              String   @id @default(cuid())
  date            DateTime @default(now())
  category        String
  amount          Float
  note            String
  type            String   // "expense" | "income"
  telegramChatId  String
  createdAt       DateTime @default(now())
}

model Budget {
  id              String   @id @default(cuid())
  telegramChatId  String
  category        String   // "overall" for the global monthly budget, or a category name
  amount          Float
  month           Int      // 1-12
  year            Int
  createdAt       DateTime @default(now())

  @@unique([telegramChatId, category, month, year])
}
```

### Dashboard Data Flow
- Dashboard pages use React Server Components to fetch data from Prisma directly.
- Charts and interactive elements that require client-side rendering use client components with data passed as props from server components.
- Soft refresh on tab focus: client-side `useEffect` with `visibilitychange` event listener refetches summary data.
- All API routes and server components share the same Prisma helper module — no duplication of aggregation logic.

## Testing Decisions

### Principles
- Test external behavior, not implementation details.
- Prefer integration tests that exercise real Prisma queries over mocked database calls.

### Test Seams

1. **Parser unit tests** — Pure function, no I/O. Test exhaustively with all amount formats, category mappings, income detection, filler-word removal, edge cases (empty string, unknown words, mixed case). No prior art exists (greenfield), but convention follows standard Vitest/Bun test patterns.

2. **Prisma DB helpers integration tests** — Test `addTransaction`, `undoLast`, `getMonthlyTotal`, `getCategoryTotals`, etc. against a real test PostgreSQL database (spun up via Docker or testcontainers). Verify correct aggregation queries, scoping by chat ID, date filtering.

3. **Telegram webhook integration test** — The highest-value seam. Simulate Telegram webhook POST requests to `/api/telegram/webhook` with various message texts. Assert that the correct transaction is stored in the database and that the correct response is sent back to Telegram. This exercises parser + DB + response formatting together, which catches integration bugs that unit tests miss.

4. **Dashboard API integration test** — Test API routes that serve chart/insight data. Assert correct response shapes, aggregation accuracy, and proper error handling for missing data.

Seam priority order: Webhook integration > Parser unit > DB helpers integration > Dashboard API integration. If time is constrained, prioritize the webhook integration seam since it covers the core value flow end-to-end.

## Out of Scope

- Multi-user support beyond Telegram chat ID scoping (one user = one chat ID).
- Recurring/auto-repeat transactions.
- Split transactions (one message creating multiple category entries).
- CSV/PDF export.
- Mobile app (native or PWA).
- Bank/card feed integration or auto-import.
- Multi-currency support (single currency per deployment).
- Telegram inline mode or inline keyboards (beyond basic command responses).
- Authentication/auth layer on the dashboard (intentionally single-user for now — could add basic auth later via middleware).

## Further Notes

- The keyword-to-category mapping should be stored in a config file that can be edited without redeploying (e.g., loaded from a JSON file or environment variable). For MVP, a TypeScript config object is acceptable.
- The Telegram bot token and webhook secret must never be exposed to the client. The webhook secret is used to verify that incoming requests are genuinely from Telegram.
- Prisma migration steps for Vercel deployment: generate the Prisma client at build time, run migrations via `prisma migrate deploy` in the post-deploy hook.
- The dashboard should gracefully handle empty months (no transactions yet) with empty states rather than broken charts.
- Use `bun run` for dev scripts, `bun test` for tests, `bunx prisma` for Prisma commands.

(End of file - total 143 lines)
