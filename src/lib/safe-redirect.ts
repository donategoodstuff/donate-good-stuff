/**
 * Only allow same-site paths as a post-login redirect target.
 * Blocks open redirects such as `//evil.example` or `https://evil.example`.
 */
export function safeRedirect(target?: string | null, fallback = '/account') {
  if (!target || !target.startsWith('/') || target.startsWith('//'))
    return fallback
  if (target.startsWith('/\\')) return fallback
  return target
}
