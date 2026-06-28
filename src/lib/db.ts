import { prisma } from "./prisma"

export async function addTransaction(
  telegramChatId: string,
  amount: number,
  category: string,
  note: string,
  type: "expense" | "income"
) {
  return prisma.transaction.create({
    data: { telegramChatId, amount, category, note, type },
  })
}

export async function undoLast(telegramChatId: string) {
  const last = await prisma.transaction.findFirst({
    where: { telegramChatId },
    orderBy: { createdAt: "desc" },
  })
  if (!last) return null
  await prisma.transaction.delete({ where: { id: last.id } })
  return last
}

export async function getMonthlyTransactions(telegramChatId: string, year: number, month: number) {
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)
  return prisma.transaction.findMany({
    where: {
      telegramChatId,
      date: { gte: start, lt: end },
    },
    orderBy: { date: "desc" },
  })
}

export async function getMonthlyTotal(
  telegramChatId: string,
  year: number,
  month: number,
  type?: "expense" | "income"
) {
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)
  const aggr = await prisma.transaction.aggregate({
    where: { ...(type ? { type } : {}), telegramChatId, date: { gte: start, lt: end } },
    _sum: { amount: true },
  })
  return aggr._sum.amount ?? 0
}

export async function getCategoryTotals(telegramChatId: string, year: number, month: number) {
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)
  const result = await prisma.transaction.groupBy({
    by: ["category"],
    where: { telegramChatId, date: { gte: start, lt: end } },
    _sum: { amount: true },
  })
  return result.map((r) => ({ category: r.category, total: r._sum.amount ?? 0 }))
}

export async function getRecentTransactions(telegramChatId: string, limit = 10, skip = 0) {
  return prisma.transaction.findMany({
    where: { telegramChatId },
    orderBy: { date: "desc" },
    take: limit,
    skip,
  })
}

export async function getTransactionCount(telegramChatId: string) {
  return prisma.transaction.count({ where: { telegramChatId } })
}

export async function getBudgetStatus(telegramChatId: string, year: number, month: number) {
  const budgets = await prisma.budget.findMany({
    where: { telegramChatId, month, year },
  })
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)
  const spending = await prisma.transaction.groupBy({
    by: ["category"],
    where: { telegramChatId: telegramChatId, date: { gte: start, lt: end }, type: "expense" },
    _sum: { amount: true },
  })
  const spendingMap = new Map(spending.map((s) => [s.category, s._sum.amount ?? 0]))
  const overallBudget = budgets.find((b) => b.category === "overall")
  const overallSpent = Array.from(spendingMap.values()).reduce((a, b) => a + b, 0)
  return {
    overall: overallBudget
      ? { budget: overallBudget.amount, spent: overallSpent, remaining: overallBudget.amount - overallSpent }
      : null,
    categories: budgets
      .filter((b) => b.category !== "overall")
      .map((b) => ({
        category: b.category,
        budget: b.amount,
        spent: spendingMap.get(b.category) ?? 0,
        remaining: b.amount - (spendingMap.get(b.category) ?? 0),
      })),
  }
}
