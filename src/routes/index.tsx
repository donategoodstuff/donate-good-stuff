import { createFileRoute } from '@tanstack/react-router'

// Placeholder home. Copy from docs/previous/index.md; search comes next.
export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <div className="grid gap-4">
      <h1 className="text-3xl font-semibold">
        Find the best home for your donations
      </h1>
      <p className="max-w-prose text-muted-foreground">
        Donate Good Stuff helps you find nearby nonprofits that need exactly
        what you have. Search by item, category, or organization, and see what
        is closest to you.
      </p>
      <p className="text-sm text-muted-foreground">Search is coming soon.</p>
    </div>
  )
}
