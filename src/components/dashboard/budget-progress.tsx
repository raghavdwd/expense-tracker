"use client"

export function BudgetProgress({
  summary,
  dailyBurn,
}: {
  summary: { totalExpense: number; totalIncome: number; savings: number; budget: { budget: number; spent: number; remaining: number } | null }
  dailyBurn: { cumulative: number | null; ideal: number }[]
}) {
  if (!summary.budget) {
    return (
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-1">Monthly Budget</h3>
        <p className="text-muted-foreground text-sm">No budget set</p>
      </div>
    )
  }

  const pct = Math.min((summary.budget.spent / summary.budget.budget) * 100, 100)
  const today = new Date().getDate()
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()
  const projected = daysInMonth > 0 ? (summary.totalExpense / today) * daysInMonth : 0
  const color = pct > 90 ? "bg-red-500" : pct > 70 ? "bg-yellow-500" : "bg-blue-500"

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <h3 className="text-sm font-semibold mb-3">Monthly Budget</h3>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-muted-foreground">{summary.budget.spent.toLocaleString()} spent</span>
        <span className="font-medium">{Math.round(pct)}%</span>
      </div>
      <div className="h-2 bg-border rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground mt-2">
        <span>Remaining: {summary.budget.remaining.toLocaleString()}</span>
        <span>Projected: {Math.round(projected).toLocaleString()}</span>
      </div>
    </div>
  )
}
