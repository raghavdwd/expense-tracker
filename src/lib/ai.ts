import { GoogleGenAI, Type } from "@google/genai"
import type { CallableTool, FunctionCall, FunctionDeclaration, Part } from "@google/genai"
import {
  addTransaction,
  getMonthlyTotal,
  getCategoryTotals,
  getBudgetStatus,
  getRecentTransactions,
  getTransactionCount,
} from "./db"
import { config } from "@/config"

const GEMINI_API_KEY = process.env.GEMINI_API_KEY ?? ""

const SYSTEM_PROMPT = `You are an expense tracker assistant. You help users log expenses and query their spending.

RULES:
- When the user sends a message that looks like an expense ("pizza 500", "spent 300 on uber", "salary credited 50000"), call the log_transaction tool.
- When the user asks a question ("how much on food?", "total this month", "budget status"), call the relevant query tool.
- Be conversational and concise.
- Dates and amounts should be formatted clearly.
- The user's currency is ${config.currency}.`

const TOOL_DEFINITIONS: FunctionDeclaration[] = [
  {
    name: "log_transaction",
    description: "Log an expense or income transaction",
    parameters: {
      type: Type.OBJECT,
      properties: {
        amount: { type: Type.NUMBER, description: "The amount of money" },
        category: {
          type: Type.STRING,
          description: `Category: one of ${Object.keys(config.keywordMap).join(", ")}, or describe what it is`,
        },
        note: { type: Type.STRING, description: "Brief description of what this is for" },
        type: { type: Type.STRING, description: "expense or income" },
      },
      required: ["amount", "category", "note", "type"],
    },
  },
  {
    name: "query_monthly_total",
    description: "Get total spending or income for a specific month",
    parameters: {
      type: Type.OBJECT,
      properties: {
        year: { type: Type.NUMBER, description: "Year (e.g., 2026)" },
        month: { type: Type.NUMBER, description: "Month number (1-12)" },
        type: { type: Type.STRING, description: "expense or income" },
      },
      required: ["year", "month", "type"],
    },
  },
  {
    name: "query_category_breakdown",
    description: "Get spending breakdown by category for a specific month",
    parameters: {
      type: Type.OBJECT,
      properties: {
        year: { type: Type.NUMBER, description: "Year (e.g., 2026)" },
        month: { type: Type.NUMBER, description: "Month number (1-12)" },
      },
      required: ["year", "month"],
    },
  },
  {
    name: "query_budget_status",
    description: "Get current budget vs spending status",
    parameters: {
      type: Type.OBJECT,
      properties: {
        year: { type: Type.NUMBER, description: "Year (e.g., 2026)" },
        month: { type: Type.NUMBER, description: "Month number (1-12)" },
      },
      required: ["year", "month"],
    },
  },
  {
    name: "query_recent_transactions",
    description: "Get the most recent transactions",
    parameters: {
      type: Type.OBJECT,
      properties: {
        limit: { type: Type.NUMBER, description: "Number of transactions to return (default 5)" },
      },
    },
  },
  {
    name: "query_total_transactions",
    description: "Get the total number of transactions recorded",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
]

function makeExpenseTool(chatId: string): CallableTool {
  return {
    async tool() {
      return { functionDeclarations: TOOL_DEFINITIONS }
    },
    async callTool(functionCalls: FunctionCall[]): Promise<Part[]> {
      const parts: Part[] = []
      for (const call of functionCalls) {
        const name = call.name ?? ""
        const args = (call.args as Record<string, unknown>) ?? {}
        let result: string
        switch (name) {
          case "log_transaction": {
            const t = await addTransaction(chatId, Number(args.amount), String(args.category), String(args.note), args.type as "expense" | "income")
            result = JSON.stringify({ ok: true, id: t.id, amount: t.amount, category: t.category, type: t.type })
            break
          }
          case "query_monthly_total": {
            const total = await getMonthlyTotal(chatId, Number(args.year), Number(args.month), args.type as "expense" | "income")
            result = JSON.stringify({ total, type: args.type })
            break
          }
          case "query_category_breakdown": {
            const breakdown = await getCategoryTotals(chatId, Number(args.year), Number(args.month))
            result = JSON.stringify(breakdown)
            break
          }
          case "query_budget_status": {
            const budget = await getBudgetStatus(chatId, Number(args.year), Number(args.month))
            result = JSON.stringify(budget)
            break
          }
          case "query_recent_transactions": {
            const txns = await getRecentTransactions(chatId, Number(args.limit) || 5)
            result = JSON.stringify(txns)
            break
          }
          case "query_total_transactions": {
            const count = await getTransactionCount(chatId)
            result = JSON.stringify({ total: count })
            break
          }
          default:
            result = JSON.stringify({ error: `Unknown tool: ${name}` })
        }
        parts.push({ functionResponse: { name, response: JSON.parse(result), id: call.id ?? "" } })
      }
      return parts
    },
  }
}

function makeChat(chatId: string, history?: { role: string; parts: object[] }[]) {
  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY })
  return ai.chats.create({
    model: "gemini-3.1-flash-lite",
    history: history as any,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      tools: [makeExpenseTool(chatId)],
    },
  })
}

export async function handleMessage(text: string, chatId: string): Promise<string> {
  const chat = makeChat(chatId)
  const response = await chat.sendMessage({ message: text })
  return response.text ?? ""
}

export async function chatWithAI(
  messages: { role: "user" | "model"; text: string }[],
  chatId: string,
): Promise<string> {
  const history = messages.slice(0, -1).map((m) => ({ role: m.role, parts: [{ text: m.text }] }))
  const chat = makeChat(chatId, history)
  const lastMsg = messages.at(-1)?.text ?? ""
  const response = await chat.sendMessage({ message: lastMsg })
  return response.text ?? ""
}

export async function generateSummary(chatId: string): Promise<string> {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const [totalExpense, totalIncome, budget, categories, recentTxns, txnCount] = await Promise.all([
    getMonthlyTotal(chatId, year, month, "expense"),
    getMonthlyTotal(chatId, year, month, "income"),
    getBudgetStatus(chatId, year, month),
    getCategoryTotals(chatId, year, month),
    getRecentTransactions(chatId, 5),
    getTransactionCount(chatId),
  ])

  const data = { totalExpense, totalIncome, savings: totalIncome - totalExpense, budget: budget.overall, categories, recentTxns, totalTransactions: txnCount }

  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY })
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite",
    contents: [`Generate a friendly weekly spending summary in 3-4 sentences using this data: ${JSON.stringify(data)}`],
    config: { systemInstruction: "You are an expense tracker assistant. Give concise, friendly weekly summaries." },
  })
  return response.text ?? "No data to summarize yet."
}
