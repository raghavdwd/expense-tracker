import { describe, it, expect } from "bun:test"
import { NextRequest } from "next/server"

describe("POST /api/chat", () => {
  function mockRequest(body: unknown) {
    return new NextRequest("http://localhost:3000/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  }

  it("returns 500 when TELEGRAM_CHAT_ID not set", async () => {
    const old = process.env.TELEGRAM_CHAT_ID
    delete process.env.TELEGRAM_CHAT_ID
    const { POST } = await import("../route")
    const res = await POST(mockRequest({ message: "hello" }))
    expect(res.status).toBe(500)
    process.env.TELEGRAM_CHAT_ID = old
  })

  it("returns 400 when message is missing", async () => {
    process.env.TELEGRAM_CHAT_ID = "test"
    const { POST } = await import("../route")
    const res = await POST(mockRequest({}))
    expect(res.status).toBe(400)
  })

  it("returns 400 for empty message", async () => {
    process.env.TELEGRAM_CHAT_ID = "test"
    const { POST } = await import("../route")
    const res = await POST(mockRequest({ message: "" }))
    expect(res.status).toBe(400)
  })
})
