"use client"

import { useState, useEffect, useCallback } from "react"

const currency = process.env.NEXT_PUBLIC_CURRENCY ?? "₹"
const PER_PAGE = 9

type Transaction = { id: string; date: string | Date; category: string; amount: number; note: string; type: string }

export function RecentTransactions({ transactions: initial }: { transactions: Transaction[] }) {
  const [page, setPage] = useState(1)
  const [txns, setTxns] = useState(initial)
  const [total, setTotal] = useState(initial.length)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch(`/api/dashboard?page=1&limit=${PER_PAGE}`)
      .then((r) => r.json())
      .then((json) => setTotal(json.total))
      .catch(() => {})
  }, [])

  const fetchPage = useCallback(async (p: number) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/dashboard?page=${p}&limit=${PER_PAGE}`)
      const json = await res.json()
      setTxns(json.transactions)
      setTotal(json.total)
    } catch {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (page > 1) fetchPage(page)
  }, [page, fetchPage])

  const totalPages = Math.ceil(total / PER_PAGE)

  const handleDelete = async (id: string) => {
    setTxns((prev) => prev.filter((t) => t.id !== id))
    setTotal((prev) => prev - 1)
    await fetch("/api/telegram/undo", { method: "POST", body: JSON.stringify({ id }) }).catch(() => {})
  }

  if (total === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-1">Recent Transactions</h3>
        <p className="text-muted-foreground text-sm">No transactions yet</p>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <h3 className="text-sm font-semibold mb-3">Recent Transactions</h3>
      <div className="space-y-1">
        {txns.map((t) => (
          <div key={t.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${t.type === "income" ? "bg-green-500" : "bg-red-500"}`} />
              <div className="min-w-0">
                <p className="text-sm truncate">{t.note || t.category}</p>
                <p className="text-xs text-muted-foreground">{t.category} · {new Date(t.date).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={`text-sm font-medium ${t.type === "income" ? "text-green-400" : "text-red-400"}`}>
                {t.type === "income" ? "+" : "-"}{currency}{t.amount.toLocaleString()}
              </span>
              <button
                onClick={() => handleDelete(t.id)}
                className="text-xs text-muted-foreground hover:text-red-400 transition-colors"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 text-sm text-muted-foreground">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || loading}
            className="px-3 py-1 rounded-md border border-border hover:bg-border/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ← Prev
          </button>
          <span>
            Page {page} of {totalPages}
            {loading && <span className="ml-2 animate-pulse">···</span>}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || loading}
            className="px-3 py-1 rounded-md border border-border hover:bg-border/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  )
}
