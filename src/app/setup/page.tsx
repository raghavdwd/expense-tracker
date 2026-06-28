import Link from "next/link"

export default function SetupPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-card border border-border rounded-xl p-8 space-y-4">
        <h1 className="text-xl font-bold">Setup Required</h1>
        <p className="text-sm text-muted-foreground">
          Set <code className="text-accent">TELEGRAM_CHAT_ID</code> in your <code className="text-accent">.env</code> file.
        </p>
        <p className="text-sm text-muted-foreground">
          To get your chat ID, send a message to your bot and visit:
        </p>
        <code className="block text-xs bg-background border border-border rounded p-3 break-all">
          https://api.telegram.org/bot&lt;YOUR_BOT_TOKEN&gt;/getUpdates
        </code>
        <p className="text-sm text-muted-foreground">
          Look for <code className="text-accent">chat.id</code> in the response.
        </p>
        <div className="pt-2">
          <Link
            href="/dashboard"
            className="text-sm text-accent hover:underline"
          >
            Try again after setting the variable
          </Link>
        </div>
      </div>
    </div>
  )
}
