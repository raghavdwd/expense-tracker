import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { cn } from "@/lib/utils"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "Expense Tracker",
  description: "Personal monthly expense tracker",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("dark", "h-full", "antialiased", inter.variable, "font-sans")}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  )
}
