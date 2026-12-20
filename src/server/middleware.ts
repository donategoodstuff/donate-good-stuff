import { createMiddleware } from '@tanstack/react-start'

// Server-function middleware. This module is safe to import from code that
// also reaches the client bundle: the `.server()` bodies are stripped there,
// and the server-only auth module is loaded lazily inside them.

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: 'UNAUTHENTICATED' | 'FORBIDDEN',
  ) {
    super(message)
  }
}

/** Requires a signed-in, active user. Adds `context.user`. */
export const requireUser = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const { getSessionUser } = await import('./auth')
    const user = await getSessionUser()
    if (!user) throw new AuthError('Sign in required', 'UNAUTHENTICATED')
    return next({ context: { user } })
  },
)

/** Requires a platform admin. */
export const requireAdmin = createMiddleware({ type: 'function' })
  .middleware([requireUser])
  .server(async ({ next, context }) => {
    if (context.user.role !== 'ADMIN') {
      throw new AuthError('Admins only', 'FORBIDDEN')
    }
    return next()
  })
