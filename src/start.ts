import { createMiddleware, createStart } from '@tanstack/react-start'
import { resolveOldUrl } from '#/lib/redirects'

/** 301 old donategoodstuff.org URLs to their new routes. See src/lib/redirects.ts. */
const redirectOldUrls = createMiddleware().server(({ request, next }) => {
  const url = new URL(request.url)
  const target = resolveOldUrl(url.pathname)
  if (target) {
    return new Response(null, {
      status: 301,
      headers: { Location: target },
    })
  }
  return next()
})

export const startInstance = createStart(() => ({
  requestMiddleware: [redirectOldUrls],
}))
