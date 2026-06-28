import { describe, it, expect, beforeAll, afterAll } from "bun:test"

const CHAT_ID = "webhook-test-chat"
const YEAR = 2026
const MONTH = 6
const BOT_TOKEN = "test-bot-token"
const WEBHOOK_SECRET = "test-secret"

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
}

function buildRequest(body: unknown, secret?: string) {
  return new Request("http://localhost:3000/api/telegram/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(secret ? { "X-Telegram-Bot-Api-Secret-Token": secret } : {}),
    },
    body: JSON.stringify(body),
  })
}

describe("Telegram webhook (integration)", () => {
  let dbReachable: boolean

  beforeAll(async () => {
    if (process.env.SKIP_DB_TESTS === "1") {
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

  const runIfAi = (fn: () => void) => {
    if (dbReachable && process.env.GEMINI_API_KEY) fn()
  }

  it("rejects requests without secret token", () =>
    runIfDb(async () => {
      const { POST } = await import("../route")
      const res = await POST(buildRequest({ message: { chat: { id: 1 }, text: "hello" } }))
      expect(res.status).toBe(401)
    }))

  it("logs expense from natural language message", () =>
    runIfAi(async () => {
      process.env.TELEGRAM_BOT_TOKEN = BOT_TOKEN
      process.env.TELEGRAM_WEBHOOK_SECRET = WEBHOOK_SECRET
      process.env.TELEGRAM_CHAT_ID = CHAT_ID

      const { POST } = await import("../route")
      const res = await POST(
        buildRequest(
          {
            message: {
              chat: { id: Number.parseInt(CHAT_ID) },
              text: "spent 500 on ola",
            },
          },
          WEBHOOK_SECRET
        )
      )
      expect(res.status).toBe(200)

      const prisma = await getPrisma()
      const txns = await prisma.transaction.findMany({
        where: { telegramChatId: CHAT_ID },
      })
      expect(txns.length).toBeGreaterThan(0)
      const last = txns[txns.length - 1]
      expect(last.amount).toBe(500)
      expect(last.category).toBe("travel")
      expect(last.type).toBe("expense")
    }))

  it("logs income from salary message", () =>
    runIfAi(async () => {
      const { POST } = await import("../route")
      await POST(
        buildRequest(
          {
            message: {
              chat: { id: Number.parseInt(CHAT_ID) },
              text: "salary credited 50000",
            },
          },
          WEBHOOK_SECRET
        )
      )

      const prisma = await getPrisma()
      const txns = await prisma.transaction.findMany({
        where: { telegramChatId: CHAT_ID, type: "income" },
      })
      expect(txns.length).toBeGreaterThan(0)
      expect(txns[txns.length - 1].amount).toBe(50000)
    }))

  it("handles unknown message gracefully", () =>
    runIfAi(async () => {
      const { POST } = await import("../route")
      const res = await POST(
        buildRequest(
          {
            message: {
              chat: { id: Number.parseInt(CHAT_ID) },
              text: "blah blah blah",
            },
          },
          WEBHOOK_SECRET
        )
      )
      expect(res.status).toBe(200)
    }))

  it("responds to /help command", () =>
    runIfDb(async () => {
      const { POST } = await import("../route")
      const res = await POST(
        buildRequest(
          {
            message: {
              chat: { id: Number.parseInt(CHAT_ID) },
              text: "/help",
            },
          },
          WEBHOOK_SECRET
        )
      )
      expect(res.status).toBe(200)
    }))

  it("responds to /undo when no transactions", () =>
    runIfDb(async () => {
      await cleanDb()
      const { POST } = await import("../route")
      const res = await POST(
        buildRequest(
          {
            message: {
              chat: { id: 999 },
              text: "/undo",
            },
          },
          WEBHOOK_SECRET
        )
      )
      expect(res.status).toBe(200)
    }))

  it("returns 200 for update without text", () =>
    runIfDb(async () => {
      const { POST } = await import("../route")
      const res = await POST(
        buildRequest({ message: { chat: { id: 1 } } }, WEBHOOK_SECRET)
      )
      expect(res.status).toBe(200)
    }))
})
