import { PrismaClient } from "@/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
})

const CHAT_ID = process.env.TELEGRAM_CHAT_ID ?? "123456789"
const NOW = new Date()
const CY = NOW.getFullYear()
const CM = NOW.getMonth() + 1

const categories = ["food", "travel", "groceries", "luxuries", "investments", "utilities", "health", "entertainment", "other"]

const merchants: Record<string, string[]> = {
  food: ["swiggy", "zomato", "chai", "coffee", "pizza hut", "dominos", "lunch", "dinner"],
  travel: ["ola", "uber", "metro", "bus", "train", "flight"],
  groceries: ["blinkit", "zepto", "bigbasket", "dmart", "vegetables"],
  luxuries: ["netflix", "amazon", "myntra", "movie", "shopping"],
  investments: ["sip", "stocks", "mutual fund", "nifty etf"],
  utilities: ["electricity", "wifi bill", "phone recharge", "water"],
  health: ["medicine", "doctor", "pharmacy", "lab test"],
  entertainment: ["game", "concert", "bar", "pub"],
  other: ["random", "misc", "general"],
}

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pick<T>(arr: T[]): T {
  return arr[rand(0, arr.length - 1)]
}

function generateDate(year: number, month: number, day: number) {
  return new Date(year, month - 1, day, rand(6, 22), rand(0, 59))
}

async function main() {
  console.log(`Seeding data for chat: ${CHAT_ID}`)

  await prisma.transaction.deleteMany({ where: { telegramChatId: CHAT_ID } })
  await prisma.budget.deleteMany({ where: { telegramChatId: CHAT_ID } })

  // Seed budgets
  const budgets = [
    { category: "overall", amount: 50000 },
    { category: "food", amount: 10000 },
    { category: "travel", amount: 8000 },
    { category: "groceries", amount: 12000 },
    { category: "luxuries", amount: 5000 },
    { category: "investments", amount: 30000 },
    { category: "utilities", amount: 5000 },
    { category: "health", amount: 3000 },
    { category: "entertainment", amount: 3000 },
  ]

  for (const b of budgets) {
    await prisma.budget.create({
      data: {
        telegramChatId: CHAT_ID,
        category: b.category,
        amount: b.amount,
        month: CM,
        year: CY,
      },
    })
  }
  console.log(`  ✓ ${budgets.length} budgets created`)

  // Seed income entries (2-3 per month)
  const incomeEntries = [
    { note: "salary credited", amount: 50000, day: 1 },
    { note: "freelance payment received", amount: 8000, day: 15 },
  ]

  const transactions: { telegramChatId: string; amount: number; category: string; note: string; type: string; date: Date }[] = []

  for (const inc of incomeEntries) {
    transactions.push({
      telegramChatId: CHAT_ID,
      amount: inc.amount,
      category: "salary",
      note: inc.note,
      type: "income",
      date: generateDate(CY, CM, inc.day),
    })
  }

  // Seed expense entries — ~40 transactions for current month
  const daysInMonth = new Date(CY, CM, 0).getDate()
  const numExpenses = 40

  for (let i = 0; i < numExpenses; i++) {
    const cat = pick(categories)
    const merchant = pick(merchants[cat])
    const day = rand(1, daysInMonth)

    let amount: number
    switch (cat) {
      case "food":
        amount = rand(50, 600)
        break
      case "travel":
        amount = rand(80, 800)
        break
      case "groceries":
        amount = rand(200, 2000)
        break
      case "luxuries":
        amount = rand(100, 3000)
        break
      case "investments":
        amount = rand(1000, 10000)
        break
      case "utilities":
        amount = rand(200, 3000)
        break
      case "health":
        amount = rand(100, 1500)
        break
      case "entertainment":
        amount = rand(200, 2000)
        break
      default:
        amount = rand(50, 500)
    }

    transactions.push({
      telegramChatId: CHAT_ID,
      amount,
      category: cat,
      note: merchant,
      type: "expense",
      date: generateDate(CY, CM, day),
    })
  }

  await prisma.transaction.createMany({ data: transactions })
  console.log(`  ✓ ${transactions.length} transactions created (${incomeEntries.length} income + ${numExpenses} expenses)`)

  // Seed ~3 months of past trend data (just aggregated, not full detail)
  for (let offset = 1; offset <= 5; offset++) {
    const d = new Date(CY, CM - 1 - offset, 1)
    const y = d.getFullYear()
    const m = d.getMonth() + 1
    const pd = new Date(y, m, 0).getDate()
    const numPast = rand(15, 30)

    for (let i = 0; i < numPast; i++) {
      const cat = pick(categories)
      const merchant = pick(merchants[cat])
      const day = rand(1, pd)

      let amount: number
      switch (cat) {
        case "food":
          amount = rand(50, 600)
          break
        case "travel":
          amount = rand(80, 800)
          break
        case "groceries":
          amount = rand(200, 2000)
          break
        case "luxuries":
          amount = rand(100, 3000)
          break
        case "investments":
          amount = rand(1000, 10000)
          break
        case "utilities":
          amount = rand(200, 3000)
          break
        case "health":
          amount = rand(100, 1500)
          break
        case "entertainment":
          amount = rand(200, 2000)
          break
        default:
          amount = rand(50, 500)
      }

      transactions.push({
        telegramChatId: CHAT_ID,
        amount,
        category: cat,
        note: merchant,
        type: "expense",
        date: generateDate(y, m, day),
      })
    }
  }

  // Also add income for past months
  for (let offset = 1; offset <= 5; offset++) {
    const d = new Date(CY, CM - 1 - offset, 1)
    const y = d.getFullYear()
    const m = d.getMonth() + 1
    transactions.push({
      telegramChatId: CHAT_ID,
      amount: 50000,
      category: "salary",
      note: "salary credited",
      type: "income",
      date: generateDate(y, m, 1),
    })
  }

  await prisma.transaction.createMany({ data: transactions.slice(numExpenses + incomeEntries.length) })
  console.log(`  ✓ ${transactions.length - numExpenses - incomeEntries.length} historical transactions created`)

  const total = await prisma.transaction.count({ where: { telegramChatId: CHAT_ID } })
  console.log(`\nDone! Total transactions: ${total}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
