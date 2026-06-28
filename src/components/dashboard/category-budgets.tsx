"use client"

const currency = process.env.NEXT_PUBLIC_CURRENCY ?? "₹"

export function CategoryBudgets({
  categories,
  budgets,
}: {
  categories: { category: string; total: number; percentage: number }[]
  budgets: { category: string; budget: number; spent: number; remaining: number }[]
}) {
  const budgetMap = new Map(budgets.map((b) => [b.category, b]))
  const items = categories.filter((c) => c.total > 0)

  if (items.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-1">Spending by Category</h3>
        <p className="text-muted-foreground text-sm">No data yet</p>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <h3 className="text-sm font-semibold mb-3">Spending by Category</h3>
      <div className="space-y-3">
        {items.map((c) => {
          const b = budgetMap.get(c.category)
          const pct = b ? Math.round((b.spent / b.budget) * 100) : null
          const overBudget = pct !== null && pct > 100

          return (
            <div key={c.category}>
              <div className="flex justify-between text-sm mb-0.5">
                <span className="capitalize">{c.category}</span>
                <span className="text-muted-foreground">
                  {currency}{c.total.toLocaleString()}
                  {b && (
                    <span className={`ml-1.5 ${overBudget ? "text-red-400" : ""}`}>
                      / {currency}{b.budget.toLocaleString()}
                    </span>
                  )}
                </span>
              </div>
              <div className="h-1.5 bg-border rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    overBudget ? "bg-red-500" : pct !== null && pct > 80 ? "bg-yellow-500" : "bg-blue-500"
                  }`}
                  style={{ width: `${Math.min(pct ?? c.percentage, 100)}%` }}
                />
              </div>
              {b && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {overBudget
                    ? `${currency}${(b.spent - b.budget).toLocaleString()} over budget`
                    : `${currency}${b.remaining.toLocaleString()} left`}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
