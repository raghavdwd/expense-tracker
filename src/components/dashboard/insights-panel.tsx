"use client"

export function InsightsPanel({ insights }: { insights: string[] }) {
  if (insights.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-6">
        <h3 className="text-sm font-semibold mb-1">Insights</h3>
        <p className="text-muted-foreground text-sm">Not enough data yet</p>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <h3 className="text-sm font-semibold mb-3">Insights</h3>
      <ul className="space-y-2">
        {insights.map((insight, idx) => (
          <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
            <span className="mt-0.5">•</span>
            <span>{insight}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
