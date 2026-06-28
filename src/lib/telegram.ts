import { config } from "@/config"

const TELEGRAM_API = `https://api.telegram.org/bot${config.telegramBotToken}`

export async function sendMessage(chatId: number, text: string) {
  const res = await fetch(`${TELEGRAM_API}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
  })
  if (!res.ok) {
    console.error("Telegram API error", await res.text())
  }
}
