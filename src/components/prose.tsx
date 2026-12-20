/** Page wrapper for text content pages. */
export function ContentPage({
  title,
  lead,
  children,
}: {
  title: string
  lead?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <article className="grid max-w-prose gap-6">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold">{title}</h1>
        {lead && <p className="text-lg text-muted-foreground">{lead}</p>}
      </header>
      {children}
    </article>
  )
}

export function Section({
  title,
  id,
  children,
}: {
  title: string
  id?: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="grid scroll-mt-20 gap-2">
      <h2 className="text-xl font-medium">{title}</h2>
      <div className="grid gap-3 leading-relaxed">{children}</div>
    </section>
  )
}
