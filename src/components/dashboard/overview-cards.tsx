"use client"

const currency = process.env.NEXT_PUBLIC_CURRENCY ?? "₹"

export function OverviewCards({
  summary,
}: {
  summary: { totalExpense: number; totalIncome: number; savings: number; budget: { budget: number; spent: number; remaining: number } | null }
}) {
  const cards = [
    { label: "Total Spent", value: summary.totalExpense, color: "text-red-400" },
    { label: "Total Income", value: summary.totalIncome, color: "text-green-400" },
    { label: "Savings", value: summary.savings, color: summary.savings >= 0 ? "text-green-400" : "text-red-400" },
    {
      label: "Budget Left",
      value: summary.budget?.remaining ?? 0,
      color: (summary.budget?.remaining ?? 0) >= 0 ? "text-blue-400" : "text-red-400",
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => (
        <div key={c.label} className="bg-card border border-border rounded-xl p-4">
          <p className="text-muted-foreground text-xs uppercase tracking-wider">{c.label}</p>
          <p className={`text-2xl font-bold mt-1 ${c.color}`}>
            {currency}{c.value.toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  )
}
