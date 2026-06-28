"use client"

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts"

export function DailyBurnChart({ data }: { data: { date: string; cumulative: number | null; ideal: number }[] }) {
  const chartData = data.map((d) => ({
    ...d,
    day: new Date(d.date).getDate(),
  }))

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <h3 className="text-sm font-semibold mb-3">Daily Burn</h3>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#a1a1aa" }} />
          <YAxis tick={{ fontSize: 12, fill: "#a1a1aa" }} />
          <Tooltip
            contentStyle={{ background: "#18181b", border: "1px solid #27272a", borderRadius: 8, fontSize: 13 }}
          />
          <Line type="monotone" dataKey="ideal" stroke="#52525b" strokeWidth={2} dot={false} strokeDasharray="4 4" />
          <Line type="monotone" dataKey="cumulative" stroke="#3b82f6" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
