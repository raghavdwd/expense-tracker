import { NextRequest, NextResponse } from "next/server"
import { chatWithAI } from "@/lib/ai"

const CHAT_ID = process.env.TELEGRAM_CHAT_ID ?? ""

export async function POST(request: NextRequest) {
  if (!CHAT_ID) {
    return NextResponse.json({ error: "TELEGRAM_CHAT_ID not set" }, { status: 500 })
  }

  const body = await request.json()
  const { message, history } = body as {
    message: string
    history?: { role: "user" | "model"; text: string }[]
  }

  if (!message) {
    return NextResponse.json({ error: "message is required" }, { status: 400 })
  }

  const msgs = [...(history ?? []), { role: "user" as const, text: message }]

  try {
    const reply = await chatWithAI(msgs, CHAT_ID)
    return NextResponse.json({ reply })
  } catch (err) {
    console.error("Chat AI error:", err)
    return NextResponse.json({ error: "AI processing failed" }, { status: 500 })
  }
}
