import { redirect } from "next/navigation"
import { fetchDashboardData } from "@/lib/dashboard"
import { DashboardHome } from "@/components/dashboard/dashboard-home"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const chatId = process.env.TELEGRAM_CHAT_ID ?? ""
  if (!chatId) redirect("/setup")

  const data = await fetchDashboardData(chatId)
  return <DashboardHome data={data} />
}
