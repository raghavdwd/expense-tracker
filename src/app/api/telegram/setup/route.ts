import { NextResponse } from "next/server"
import { config } from "@/config"

export async function POST(request: Request) {
  const { webhookUrl } = await request.json()

  if (!webhookUrl) {
    return NextResponse.json({ error: "webhookUrl required" }, { status: 400 })
  }

  const res = await fetch(
    `https://api.telegram.org/bot${config.telegramBotToken}/setWebhook`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: webhookUrl,
        secret_token: config.telegramWebhookSecret,
        allowed_updates: ["message"],
      }),
    }
  )

  const data = await res.json()

  if (!data.ok) {
    return NextResponse.json({ error: data.description }, { status: 500 })
  }

  return NextResponse.json({ ok: true, description: data.description })
}

export async function GET() {
  const res = await fetch(
    `https://api.telegram.org/bot${config.telegramBotToken}/getWebhookInfo`
  )
  const data = await res.json()

  if (!data.ok) {
    return NextResponse.json({ error: data.description }, { status: 500 })
  }

  return NextResponse.json(data.result)
}
