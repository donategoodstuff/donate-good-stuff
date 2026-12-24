import { Bike, BookOpen, Shirt } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '#/lib/utils'

/*
 * The logo's circle as picture frames. Until Jen sends photos (docs/brand.md,
 * shot list), each frame holds a line icon of a donated thing.
 */
const FRAMES: Array<{ icon: LucideIcon; className: string }> = [
  {
    icon: Shirt,
    className: 'left-[24%] top-[6%] size-[52%] bg-card text-primary',
  },
  {
    icon: BookOpen,
    className: 'left-0 top-[44%] size-[34%] bg-amber/35 text-amber-foreground',
  },
  {
    icon: Bike,
    className: 'right-0 top-[50%] size-[31%] bg-brand-light/25 text-primary',
  },
]

export function CircleFrames({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'relative aspect-[300/250] w-[220px] md:w-[300px]',
        className,
      )}
    >
      <svg
        viewBox="0 0 160 160"
        fill="none"
        className="absolute top-[-4%] left-[16%] w-[68%]"
      >
        <path
          d="M80 6a74 74 0 1 1-60 30"
          stroke="var(--brand)"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
      {FRAMES.map(({ icon: Icon, className: c }, i) => (
        <span
          key={i}
          className={cn(
            'absolute grid place-items-center rounded-full shadow-[0_0_0_6px_var(--secondary)]',
            c,
          )}
        >
          <Icon className="size-[44%]" strokeWidth={1.6} />
        </span>
      ))}
    </div>
  )
}
