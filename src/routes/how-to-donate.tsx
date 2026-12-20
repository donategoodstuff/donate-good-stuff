import { Link, createFileRoute } from '@tanstack/react-router'
import { Baby, Flower2, Search, Users } from 'lucide-react'
import { ContentPage, Panel, Section } from '#/components/prose'

// Copy: old How to Donate page, word for word
// (docs/previous/unlisted/how-to-donate-good-stuff.md).
// Only fix: "where there items" → "where their items".
export const Route = createFileRoute('/how-to-donate')({
  head: () => ({ meta: [{ title: 'How to donate · Donate Good Stuff' }] }),
  component: HowToDonatePage,
})

function HowToDonatePage() {
  return (
    <ContentPage title="How to Donate Good Stuff">
      <Panel>
        <Section title="EVERYDAY DO-GOODERS" icon={Search}>
          <p>
            Go to the{' '}
            <Link to="/search" className="text-primary underline">
              Search
            </Link>{' '}
            page to look for items needed by your neighborhood charities. Bring
            items in. It is that easy to make a difference everyday.
          </p>
        </Section>
      </Panel>
      <Panel>
        <Section title="LITTLE GIVERS - Teach Kids About" icon={Baby}>
          <p>
            Want a way to help kids understand the importance and impact of
            giving? When you search together for needed donations and read about
            the impact together, you have a chance to talk about how even
            children can make a difference. Collect the goods from your closets
            and attic, or even buy something new. Bring children with you to
            deliver the goods so they get a hands-on sense of where their items
            are going and how one child can truly make a difference to someone
            else.
          </p>
        </Section>
      </Panel>
      <Panel>
        <Section title="SUPER GROUPS - Make a Big Impact together" icon={Users}>
          <p>
            Remember the Justice League? A group of amazing superheroes who
            worked together to save the world? Get your church group, book club,
            friends, neighbors or other group together to be a superhero for one
            cause or one organization in your area. Use the search page to find
            a cause or organization you care about, download the list of what is
            needed, gather it all together (like a scavenger hunt!) and deliver
            it. Then celebrate the impact you were able to make together. What
            an amazing project for a birthday or other celebration!
          </p>
        </Section>
      </Panel>
      <Panel>
        <Section
          title="HONORING LIVES LIVED - Estate Sale Alternative"
          icon={Flower2}
        >
          <p>
            Give meaningful items a new home where they are needed and will be
            appreciated. Use the search feature to help find causes that were
            important to your loved ones to honor their memory.
          </p>
        </Section>
      </Panel>
    </ContentPage>
  )
}
