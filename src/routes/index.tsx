import { Link, createFileRoute } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'

// Placeholder home. Full copy comes from docs/previous/index.md.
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
      <Button asChild className="justify-self-start">
        <Link to="/search">I have stuff to donate</Link>
      </Button>
    </div>
  )
}
