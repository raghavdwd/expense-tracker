# Work Sections — Monthly Expense Tracker

## 1. Project Scaffold
Init Bun + Next.js (App Router, strict TS), Prisma, Tailwind, shadcn/ui, Recharts, Inter font. Docker compose for Postgres. Basic folder layout.

## 2. Config Module
`src/config/index.ts`: env vars, keyword→category map, income triggers, monthly/per-category budgets, currency. Typed config object.

## 3. Parser Module
`src/lib/parser.ts`: pure fn `parseMessage(text) → ParsedTransaction | null`. Handles amount formats (1.5k, ₹500, 2l, etc.), category inference from keywords, income detection, filler-word removal, clean notes.

## 4. Prisma Schema + DB Helpers
Schema with `Transaction` + `Budget` models. `src/lib/db.ts`: `addTransaction`, `undoLast`, `getMonthlyTransactions`, `getMonthlyTotal`, `getCategoryTotals`, `getRecentTransactions`, `getBudgetStatus`. All scoped by `telegramChatId`.

## 5. Telegram Webhook
`app/api/telegram/webhook/route.ts`: verify secret, parse msg, route commands (`/total`, `/undo`, `/budget`, `/help`), log expenses, format reply with amount + category + budget status.

## 6. Dashboard API Routes
Server data endpoints: aggregated stats, chart data, spending insights, recent transactions. Consumed by RSCs.

## 7. Dashboard UI
Dark-themed layout. Overview cards (total spent/income/savings/budget). Budget progress bar. Donut chart (category breakdown). Daily burn line chart. 6-month trend. Category budgets (red when exceeded). Recent tx list with delete. Auto-generated insights. Responsive. Tab-visibility refresh.

## 8. Tests
Parser unit tests (exhaustive formats/edges). DB helpers integration (real Postgres). Webhook integration (highest priority — simulates POST→DB→reply). Dashboard API integration.
