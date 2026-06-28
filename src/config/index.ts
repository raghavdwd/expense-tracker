export const config = {
  currency: process.env.CURRENCY ?? "₹",
  monthlyBudget: Number(process.env.MONTHLY_BUDGET) || 50000,
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN ?? "",
  telegramWebhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET ?? "",
  categoryBudgets: parseCategoryBudgets(process.env.CATEGORY_BUDGETS),
  keywordMap: {
    travel: ["ola", "uber", "metro", "train", "bus", "flight", "cab", "auto", "rickshaw"],
    food: ["swiggy", "zomato", "chai", "coffee", "restaurant", "pizza", "burger", "lunch", "dinner", "breakfast"],
    groceries: ["blinkit", "zepto", "bigbasket", "grocery", "vegetables", "milk", "dmart"],
    luxuries: ["netflix", "gym", "movie", "shopping", "amazon", "myntra", "ott", "prime"],
    investments: ["sip", "etf", "stocks", "mutual fund", "nifty", "index fund"],
    utilities: ["electricity", "water", "gas", "wifi", "internet", "phone", "recharge"],
    health: ["medicine", "doctor", "hospital", "lab", "pharmacy", "health"],
    entertainment: ["game", "concert", "club", "bar", "pub", "sports"],
  },
  incomeTriggers: ["salary", "credited", "received", "cashback", "refund", "income", "deposit", "payment received"],
  fillerWords: ["spent", "paid", "for", "on", "in", "of", "to", "the", "a", "an", "is", "was", "being"],
} as const

function parseCategoryBudgets(raw: string | undefined): Record<string, number> {
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, number>
  } catch {
    return {}
  }
}
