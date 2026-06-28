import { NextResponse } from "next/server"
import { generateSummary } from "@/lib/ai"
import { sendMessage } from "@/lib/telegram"

const CHAT_ID = Number(process.env.TELEGRAM_CHAT_ID ?? "0")
const CRON_SECRET = process.env.CRON_SECRET ?? ""

export async function GET(request: Request) {
  const auth = request.headers.get("Authorization")
  if (auth !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  }

  if (!CHAT_ID) {
    return NextResponse.json({ error: "TELEGRAM_CHAT_ID not set" }, { status: 500 })
  }

  try {
    const summary = await generateSummary(CHAT_ID.toString())
    await sendMessage(CHAT_ID, `📊 <b>Weekly Summary</b>\n\n${summary}`)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("Weekly summary error:", err)
    return NextResponse.json({ error: "failed" }, { status: 500 })
  }
}
