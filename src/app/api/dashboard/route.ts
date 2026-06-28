import { NextRequest, NextResponse } from "next/server"
import { fetchDashboardData } from "@/lib/dashboard"
import { getRecentTransactions, getTransactionCount } from "@/lib/db"

const CHAT_ID = process.env.TELEGRAM_CHAT_ID ?? ""

export async function GET(request: NextRequest) {
  if (!CHAT_ID) {
    return NextResponse.json({ error: "TELEGRAM_CHAT_ID not set" }, { status: 500 })
  }

  const { searchParams } = request.nextUrl

  if (searchParams.has("page")) {
    const page = Math.max(1, Number(searchParams.get("page")) || 1)
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 20))
    const skip = (page - 1) * limit
    const [transactions, total] = await Promise.all([
      getRecentTransactions(CHAT_ID, limit, skip),
      getTransactionCount(CHAT_ID),
    ])
    return NextResponse.json({ transactions, total, page, limit, totalPages: Math.ceil(total / limit) })
  }

  const data = await fetchDashboardData(CHAT_ID)
  return NextResponse.json(data)
}
