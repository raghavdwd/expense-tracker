import { prisma } from "./prisma"
import {
  getMonthlyTotal,
  getCategoryTotals,
  getRecentTransactions,
  getBudgetStatus,
} from "./db"

export type DashboardData = {
  summary: {
    totalExpense: number
    totalIncome: number
    savings: number
    budget: { budget: number; spent: number; remaining: number } | null
  }
  categoryBudgets: { category: string; budget: number; spent: number; remaining: number }[]
  categories: { category: string; total: number; percentage: number }[]
  dailyBurn: { date: string; cumulative: number | null; ideal: number }[]
  trend: { year: number; month: number; total: number }[]
  transactions: Awaited<ReturnType<typeof getRecentTransactions>>
  insights: string[]
}

export async function fetchDashboardData(chatId: string): Promise<DashboardData> {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const [totalExpense, totalIncome, budget, categories, transactions] = await Promise.all([
    getMonthlyTotal(chatId, year, month, "expense"),
    getMonthlyTotal(chatId, year, month, "income"),
    getBudgetStatus(chatId, year, month),
    getCategoryTotals(chatId, year, month),
    getRecentTransactions(chatId, 20),
  ])

  const savings = totalIncome - totalExpense
  const totalSpent = categories.reduce((s, c) => s + c.total, 0)
  const categoriesWithPct = categories.map((c) => ({
    ...c,
    percentage: totalSpent > 0 ? Math.round((c.total / totalSpent) * 100) : 0,
  }))

  const [dailyBurn, trend] = await Promise.all([
    getDailyBurn(chatId, year, month),
    getTrend(chatId, 6),
  ])

  const insights = generateInsights(totalExpense, totalIncome, budget, categories, transactions)

  return {
    summary: { totalExpense, totalIncome, savings, budget: budget.overall },
    categoryBudgets: budget.categories,
    categories: categoriesWithPct,
    dailyBurn,
    trend,
    transactions,
    insights,
  }
}

async function getDailyBurn(chatId: string, year: number, month: number) {
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)
  const transactions = await prisma.transaction.findMany({
    where: { telegramChatId: chatId, type: "expense", date: { gte: start, lt: end } },
    select: { date: true, amount: true },
    orderBy: { date: "asc" },
  })

  const daysInMonth = new Date(year, month, 0).getDate()
  const today = new Date().getDate()
  const dailyTotals: Record<number, number> = {}
  for (const t of transactions) {
    const d = new Date(t.date).getDate()
    dailyTotals[d] = (dailyTotals[d] ?? 0) + t.amount
  }

  const totalExp = transactions.reduce((s, t) => s + t.amount, 0)
  let cumulative = 0
  const data = []
  for (let d = 1; d <= daysInMonth; d++) {
    cumulative += dailyTotals[d] ?? 0
    const ideal = (totalExp / daysInMonth) * d
    data.push({
      date: `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      cumulative: d <= today ? cumulative : null,
      ideal: Math.round(ideal * 100) / 100,
    })
  }
  return data
}

async function getTrend(chatId: string, months: number) {
  const now = new Date()
  const data = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const y = d.getFullYear()
    const m = d.getMonth() + 1
    const start = new Date(y, m - 1, 1)
    const end = new Date(y, m, 1)
    const aggr = await prisma.transaction.aggregate({
      where: { telegramChatId: chatId, type: "expense", date: { gte: start, lt: end } },
      _sum: { amount: true },
    })
    data.push({ year: y, month: m, total: aggr._sum.amount ?? 0 })
  }
  return data
}

function generateInsights(
  totalExpense: number,
  totalIncome: number,
  budget: { overall: { budget: number; spent: number; remaining: number } | null; categories: { category: string; budget: number; spent: number; remaining: number }[] },
  categories: { category: string; total: number }[],
  transactions: { category: string; note: string; amount: number }[]
): string[] {
  const insights: string[] = []

  const sorted = [...categories].sort((a, b) => b.total - a.total)
  if (sorted.length > 0 && sorted[0].total > 0) {
    insights.push(`Biggest category: ${sorted[0].category} (${sorted[0].total.toLocaleString()})`)
  }

  const discretionary = categories
    .filter((c) => ["food", "luxuries", "entertainment"].includes(c.category))
    .reduce((s, c) => s + c.total, 0)
  if (discretionary > 0) {
    insights.push(`Discretionary spending: ${discretionary.toLocaleString()}`)
  }

  const foodOrders = transactions.filter(
    (t) =>
      t.category === "food" &&
      ["swiggy", "zomato", "blinkit", "zepto"].some((k) => t.note.toLowerCase().includes(k))
  ).length
  if (foodOrders > 0) {
    insights.push(`Food orders this month: ${foodOrders}`)
  }

  if (budget?.overall && budget.overall.spent > budget.overall.budget) {
    insights.push("You've exceeded your monthly budget!")
  }

  const overBudget = budget?.categories?.filter((b) => {
    const c = categories.find((cat) => cat.category === b.category)
    return c && c.total > b.budget
  }).length ?? 0
  if (overBudget > 0) {
    insights.push(`${overBudget} categor${overBudget > 1 ? "ies" : "y"} exceeded budget`)
  }

  if (totalIncome > 0) {
    const savingsRate = Math.round(((totalIncome - totalExpense) / totalIncome) * 100)
    insights.push(`Savings rate: ${savingsRate}%`)
  }

  return insights
}
