import { describe, it, expect, beforeAll, afterAll } from "bun:test"

const CHAT_ID = "test-chat-id"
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

async function cleanDb() {
  const prisma = await getPrisma()
  await prisma.transaction.deleteMany({ where: { telegramChatId: CHAT_ID } })
  await prisma.budget.deleteMany({ where: { telegramChatId: CHAT_ID } })
}

describe("DB helpers (integration)", () => {
  let dbReachable: boolean

  beforeAll(async () => {
    // @ts-ignore - globalThis.Bun might not be typed
    if (typeof Bun !== "undefined" && process.env.SKIP_DB_TESTS === "1") {
      dbReachable = false
      return
    }
    dbReachable = await isDbReachable()
    if (dbReachable) {
      await cleanDb()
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

  describe("addTransaction", () => {
    it("creates a transaction", () =>
      runIfDb(async () => {
        const { addTransaction } = await import("@/lib/db")
        const t = await addTransaction(CHAT_ID, 500, "travel", "ola uber", "expense")
        expect(t.amount).toBe(500)
        expect(t.category).toBe("travel")
        expect(t.telegramChatId).toBe(CHAT_ID)
      }))

    it("creates income transaction", () =>
      runIfDb(async () => {
        const { addTransaction } = await import("@/lib/db")
        const t = await addTransaction(CHAT_ID, 50000, "salary", "salary credited", "income")
        expect(t.type).toBe("income")
      }))
  })

  describe("getMonthlyTotal", () => {
    it("returns correct sum for expense type", () =>
      runIfDb(async () => {
        const { addTransaction, getMonthlyTotal } = await import("@/lib/db")
        await addTransaction(CHAT_ID, 300, "food", "lunch", "expense")
        await addTransaction(CHAT_ID, 200, "travel", "bus", "expense")
        const total = await getMonthlyTotal(CHAT_ID, YEAR, MONTH, "expense")
        expect(total).toBe(500)
      }))

    it("returns 0 when no transactions", () =>
      runIfDb(async () => {
        const { getMonthlyTotal } = await import("@/lib/db")
        const total = await getMonthlyTotal("nonexistent-chat", YEAR, MONTH)
        expect(total).toBe(0)
      }))
  })

  describe("getCategoryTotals", () => {
    it("groups by category", () =>
      runIfDb(async () => {
        const { addTransaction, getCategoryTotals } = await import("@/lib/db")
        await addTransaction(CHAT_ID, 100, "food", "snacks", "expense")
        await addTransaction(CHAT_ID, 200, "food", "lunch", "expense")
        await addTransaction(CHAT_ID, 50, "travel", "bus", "expense")
        const cats = await getCategoryTotals(CHAT_ID, YEAR, MONTH)
        const foodCat = cats.find((c) => c.category === "food")
        expect(foodCat).toBeDefined()
        expect(foodCat!.total).toBe(300)
      }))
  })

  describe("undoLast", () => {
    it("deletes and returns most recent transaction", () =>
      runIfDb(async () => {
        const { addTransaction, undoLast } = await import("@/lib/db")
        await addTransaction(CHAT_ID, 50, "food", "chai", "expense")
        const last = await undoLast(CHAT_ID)
        expect(last).not.toBeNull()
        expect(last!.amount).toBe(50)
      }))

    it("returns null when no transactions", () =>
      runIfDb(async () => {
        const { undoLast } = await import("@/lib/db")
        const result = await undoLast("empty-chat")
        expect(result).toBeNull()
      }))
  })

  describe("getRecentTransactions", () => {
    it("returns limited recent transactions", () =>
      runIfDb(async () => {
        const { addTransaction, getRecentTransactions } = await import("@/lib/db")
        await addTransaction(CHAT_ID, 10, "food", "a", "expense")
        await addTransaction(CHAT_ID, 20, "food", "b", "expense")
        const recent = await getRecentTransactions(CHAT_ID, 1)
        expect(recent.length).toBe(1)
      }))
  })

  describe("getBudgetStatus", () => {
    it("returns null overall when no budget set", () =>
      runIfDb(async () => {
        const { getBudgetStatus } = await import("@/lib/db")
        const status = await getBudgetStatus("no-budget-chat", YEAR, MONTH)
        expect(status.overall).toBeNull()
      }))
  })
})
