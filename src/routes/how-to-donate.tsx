import { Link, createFileRoute } from '@tanstack/react-router'
import { ContentPage, Section } from '#/components/prose'

// Copy adapted from docs/previous/unlisted/how-to-donate-good-stuff.md.
export const Route = createFileRoute('/how-to-donate')({
  head: () => ({ meta: [{ title: 'How to donate · Donate Good Stuff' }] }),
  component: HowToDonatePage,
})

function HowToDonatePage() {
  return (
    <ContentPage
      title="How to donate good stuff"
      lead="Four ways to make a difference with the things you have."
    >
      <Section title="Everyday do-gooders">
        <p>
          <Link to="/search" className="underline">
            Search
          </Link>{' '}
          for items your neighborhood organizations need. Bring the items in. It
          is that easy to make a difference every day.
        </p>
      </Section>
      <Section title="Little givers: teach kids about giving">
        <p>
          Search together for needed donations and read about each
          organization's work. It is a chance to talk about how even children
          can make a difference. Gather things from closets and the attic, or
          buy something new, and bring the kids along to deliver them so they
          see where their gifts go.
        </p>
      </Section>
      <Section title="Super groups: make a big impact together">
        <p>
          Get your faith group, book club, friends, or neighbors together to
          support one cause or one organization. Find one you care about, gather
          what it needs (like a scavenger hunt), deliver it together, and
          celebrate what you did. It makes a great birthday or celebration
          project.
        </p>
      </Section>
      <Section title="Honoring lives lived: an estate-sale alternative">
        <p>
          Give meaningful items a new home where they are needed and
          appreciated. Search for causes that mattered to your loved ones to
          honor their memory.
        </p>
      </Section>
      <Section title="Before you go">
        <ul className="list-disc pl-5">
          <li>
            Check what the organization accepts and the condition it needs.
          </li>
          <li>Check drop-off hours, or call ahead if it is by appointment.</li>
          <li>Clean items and keep sets together.</li>
        </ul>
      </Section>
    </ContentPage>
  )
}
