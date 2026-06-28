"use client"

import { useEffect, useState } from "react"
import type { DashboardData } from "@/lib/dashboard"
import { OverviewCards } from "./overview-cards"
import { BudgetProgress } from "./budget-progress"
import { CategoryDonut } from "./category-donut"
import { DailyBurnChart } from "./daily-burn-chart"
import { TrendChart } from "./trend-chart"
import { CategoryBudgets } from "./category-budgets"
import { RecentTransactions } from "./recent-transactions"
import { InsightsPanel } from "./insights-panel"
import { AIChat } from "./ai-chat"

export function DashboardHome({ data: initial }: { data: DashboardData }) {
  const [data, setData] = useState(initial)

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        fetch("/api/dashboard")
          .then((r) => r.json())
          .then(setData)
          .catch(() => {})
      }
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [])

  return (
    <div className="min-h-screen bg-background p-5 md:p-10 space-y-8 w-full">
      <header className="mb-2">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm">
          {new Date().toLocaleString("default", { month: "long", year: "numeric" })}
        </p>
      </header>

      <OverviewCards summary={data.summary} />

      <div className="grid gap-8 lg:grid-cols-2 w-full">
        <div className="space-y-8">
          <BudgetProgress summary={data.summary} dailyBurn={data.dailyBurn} />
          <CategoryBudgets categories={data.categories} budgets={data.categoryBudgets} />
          <RecentTransactions transactions={data.transactions} />
        </div>
        <div className="space-y-8">
          <CategoryDonut categories={data.categories} />
          <DailyBurnChart data={data.dailyBurn} />
          <TrendChart data={data.trend} />
          <InsightsPanel insights={data.insights} />
        </div>
      </div>
      <AIChat />
    </div>
  )
}
