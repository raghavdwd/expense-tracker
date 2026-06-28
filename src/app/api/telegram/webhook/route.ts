import { NextResponse } from "next/server"
import { config } from "@/config"
import { handleMessage } from "@/lib/ai"
import { undoLast } from "@/lib/db"
import { sendMessage } from "@/lib/telegram"

type TelegramUpdate = {
  message?: {
    chat: { id: number }
    text?: string
  }
}

export async function POST(request: Request) {
  const secret = request.headers.get("X-Telegram-Bot-Api-Secret-Token")
  if (secret !== config.telegramWebhookSecret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  }

  const update: TelegramUpdate = await request.json()
  const msg = update.message
  if (!msg?.text) return NextResponse.json({ ok: true })

  const chatId = msg.chat.id
  const text = msg.text.trim()

  if (text.startsWith("/")) {
    await handleCommand(chatId, text)
  } else {
    await handleAI(chatId, text)
  }

  return NextResponse.json({ ok: true })
}

async function handleCommand(chatId: number, text: string) {
  switch (text.toLowerCase()) {
    case "/start":
    case "/help": {
      const help = [
        "<b>Expense Tracker Bot</b>",
        "",
        "Just type naturally! Examples:",
        '  <code>pizza 500</code>',
        '  <code>salary credited 50000</code>',
        '  <code>how much did I spend on food last month?</code>',
        '  <code>whats my budget status?</code>',
        "",
        "<b>Commands:</b>",
        "  /undo — delete last transaction",
        "  /help — show this message",
      ].join("\n")
      await sendMessage(chatId, help)
      return
    }

    case "/undo": {
      const deleted = await undoLast(chatId.toString())
      if (deleted) {
        await sendMessage(
          chatId,
          `↩ Deleted: ${config.currency}${deleted.amount} on ${deleted.category} (${deleted.note})`
        )
      } else {
        await sendMessage(chatId, "Nothing to undo.")
      }
      return
    }

    default:
      await sendMessage(chatId, `Unknown command. Send /help for available commands.`)
  }
}

async function handleAI(chatId: number, text: string) {
  try {
    const reply = await handleMessage(text, chatId.toString())
    await sendMessage(chatId, reply)
  } catch (err) {
    console.error("AI error:", err)
    await sendMessage(chatId, "Sorry, something went wrong processing that.")
  }
}
