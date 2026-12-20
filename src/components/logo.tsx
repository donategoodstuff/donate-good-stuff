import { cn } from '#/lib/utils'

/**
 * The Donate Good Stuff logo. Today this is the old site's 155px PNG with a
 * white background, so it sits on a white circle. Swap in an SVG from Jen
 * when it arrives (docs/brand.md).
 */
export function Logo({
  size = 48,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-border',
        className,
      )}
      style={{ width: size, height: size }}
    >
      <img
        src="/brand/logo-155.png"
        alt="Donate Good Stuff"
        width={size - 4}
        height={size - 4}
        className="rounded-full"
      />
    </span>
  )
}
