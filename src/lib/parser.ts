import { config } from "@/config"

export type ParsedTransaction = {
  amount: number
  category: string
  note: string
  type: "expense" | "income"
}

const AMOUNT_REGEX = /(?:₹|rs\.?\s*|Rs\.?\s*)?(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(k|K|lakh?|l|L)?|\b(\d+(?:\.\d{1,2})?)\s*(k|K|lakh?|l|L)\b/gi
const CURRENCY_PREFIX = /^(?:₹|rs\.?|Rs\.?)/

export function parseMessage(text: string): ParsedTransaction | null {
  const trimmed = text.trim()
  if (!trimmed) return null

  const amount = extractAmount(trimmed)
  if (amount === null) return null

  const category = inferCategory(trimmed)
  const type = isIncome(trimmed) ? "income" : "expense"
  const note = cleanNote(trimmed)

  return { amount, category, note, type }
}

function extractAmount(text: string): number | null {
  AMOUNT_REGEX.lastIndex = 0
  const match = AMOUNT_REGEX.exec(text)
  if (!match) return null

  let numStr = match[1] ?? match[3]
  let multiplier = match[2] ?? match[4] ?? ""

  if (!numStr) return null

  numStr = numStr.replace(/,/g, "")
  let value = Number.parseFloat(numStr)

  if (multiplier) {
    const ml = multiplier.toLowerCase()
    if (ml === "k") value *= 1_000
    else if (ml === "l" || ml === "lakh") value *= 100_000
  }

  return Number.isFinite(value) ? value : null
}

function inferCategory(text: string): string {
  const lower = text.toLowerCase()
  for (const [category, keywords] of Object.entries(config.keywordMap)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) return category
    }
  }
  return "other"
}

function isIncome(text: string): boolean {
  const lower = text.toLowerCase()
  return config.incomeTriggers.some((t) => lower.includes(t))
}

function cleanNote(text: string): string {
  const words = text.split(/\s+/)
  const parsedAmount = extractAmount(text)

  const clean = words.filter((w) => {
    const wl = w.toLowerCase()
    const stripped = wl.replace(CURRENCY_PREFIX, "")
    if (!stripped) return false
    if (stripped === String(parsedAmount)) return false
    if ((config.fillerWords as readonly string[]).includes(stripped)) return false
    return true
  })

  return clean.join(" ") || text
}
