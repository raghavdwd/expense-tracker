import { describe, it, expect, beforeAll, afterAll } from "bun:test"

const CHAT_ID = "dashboard-test-chat"
const YEAR = 2026
const MONTH = 6

async function getPrisma() {
  const { prisma } = await import("@/lib/prisma")
  return prisma
}

async function isDbReachable(): Promise<boolean> {
  try {
    const prisma = await getPrisma()
    await prisma.$queryRaw`SELECT 1`
    return true
  } catch {
    return false
  }
}

async function seedData() {
  const prisma = await getPrisma()
  await prisma.transaction.createMany({
    data: [
      { telegramChatId: CHAT_ID, amount: 500, category: "travel", note: "ola", type: "expense", date: new Date(YEAR, MONTH - 1, 1) },
      { telegramChatId: CHAT_ID, amount: 300, category: "food", note: "zomato", type: "expense", date: new Date(YEAR, MONTH - 1, 2) },
      { telegramChatId: CHAT_ID, amount: 200, category: "food", note: "chai", type: "expense", date: new Date(YEAR, MONTH - 1, 3) },
      { telegramChatId: CHAT_ID, amount: 50000, category: "salary", note: "salary", type: "income", date: new Date(YEAR, MONTH - 1, 1) },
    ],
  })
}

async function cleanDb() {
  const prisma = await getPrisma()
  await prisma.transaction.deleteMany({ where: { telegramChatId: CHAT_ID } })
  await prisma.budget.deleteMany({ where: { telegramChatId: CHAT_ID } })
}

describe("Dashboard data (integration)", () => {
  let dbReachable: boolean

  beforeAll(async () => {
    if (process.env.SKIP_DB_TESTS === "1") {
      dbReachable = false
      return
    }
    dbReachable = await isDbReachable()
    if (dbReachable) {
      await cleanDb()
      await seedData()
    }
  })

  afterAll(async () => {
    if (dbReachable) {
      await cleanDb()
    }
  })

  const runIfDb = (fn: () => void) => {
    if (dbReachable) fn()
  }

  describe("fetchDashboardData", () => {
    it("returns correct summary numbers", () =>
      runIfDb(async () => {
        const { fetchDashboardData } = await import("@/lib/dashboard")
        const data = await fetchDashboardData(CHAT_ID)
        expect(data.summary.totalExpense).toBe(1000)
        expect(data.summary.totalIncome).toBe(50000)
        expect(data.summary.savings).toBe(49000)
      }))

    it("returns category breakdown with percentages", () =>
      runIfDb(async () => {
        const { fetchDashboardData } = await import("@/lib/dashboard")
        const data = await fetchDashboardData(CHAT_ID)
        const cats = data.categories
        expect(cats.length).toBeGreaterThan(0)
        const travel = cats.find((c) => c.category === "travel")
        expect(travel).toBeDefined()
        expect(travel!.percentage).toBe(50)
      }))

    it("returns daily burn data for all days in month", () =>
      runIfDb(async () => {
        const { fetchDashboardData } = await import("@/lib/dashboard")
        const data = await fetchDashboardData(CHAT_ID)
        expect(data.dailyBurn.length).toBe(new Date(YEAR, MONTH, 0).getDate())
      }))

    it("returns 6-month trend", () =>
      runIfDb(async () => {
        const { fetchDashboardData } = await import("@/lib/dashboard")
        const data = await fetchDashboardData(CHAT_ID)
        expect(data.trend.length).toBe(6)
      }))

    it("returns insights", () =>
      runIfDb(async () => {
        const { fetchDashboardData } = await import("@/lib/dashboard")
        const data = await fetchDashboardData(CHAT_ID)
        expect(data.insights.length).toBeGreaterThan(0)
      }))
  })

  describe("GET /api/dashboard", () => {
    function mockNextRequest(url = "http://localhost:3000/api/dashboard") {
      const { NextRequest } = require("next/server") as typeof import("next/server")
      return new NextRequest(url)
    }

    it("returns 500 when TELEGRAM_CHAT_ID not set", () =>
      runIfDb(async () => {
        const old = process.env.TELEGRAM_CHAT_ID
        delete process.env.TELEGRAM_CHAT_ID
        const { GET } = await import("../route")
        const res = await GET(mockNextRequest())
        expect(res.status).toBe(500)
        process.env.TELEGRAM_CHAT_ID = old
      }))

    it("returns valid JSON response shape", () =>
      runIfDb(async () => {
        process.env.TELEGRAM_CHAT_ID = CHAT_ID
        const { GET } = await import("../route")
        const res = await GET(mockNextRequest())
        expect(res.status).toBe(200)
        const json = await res.json()
        expect(json).toHaveProperty("summary")
        expect(json).toHaveProperty("categories")
        expect(json).toHaveProperty("dailyBurn")
        expect(json).toHaveProperty("trend")
        expect(json).toHaveProperty("transactions")
        expect(json).toHaveProperty("insights")
      }))

    it("returns paginated transactions with page param", () =>
      runIfDb(async () => {
        process.env.TELEGRAM_CHAT_ID = CHAT_ID
        const { GET } = await import("../route")
        const res = await GET(mockNextRequest("http://localhost:3000/api/dashboard?page=1&limit=5"))
        expect(res.status).toBe(200)
        const json = await res.json()
        expect(json).toHaveProperty("transactions")
        expect(json).toHaveProperty("total")
        expect(json).toHaveProperty("page", 1)
        expect(json).toHaveProperty("limit", 5)
        expect(json).toHaveProperty("totalPages")
      }))
  })
})
