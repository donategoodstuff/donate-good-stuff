import { createFileRoute } from '@tanstack/react-router'
import { safeRedirect } from '#/lib/safe-redirect'
import { supabaseForRequest } from '#/server/supabase'

// Supabase email links (signup confirmation, password reset) land here with a
// PKCE `code`. Exchange it for a session cookie, then continue to `next`.
export const Route = createFileRoute('/auth/callback')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const code = url.searchParams.get('code')
        const next = safeRedirect(url.searchParams.get('next'))

        if (code) {
          const { error } =
            await supabaseForRequest().auth.exchangeCodeForSession(code)
          if (!error) return redirectTo(next)
        }
        return redirectTo('/login?error=link')
      },
    },
  },
})

function redirectTo(path: string) {
  return new Response(null, { status: 302, headers: { Location: path } })
}
