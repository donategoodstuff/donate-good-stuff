import { Link, createFileRoute } from '@tanstack/react-router'
import { Section } from '#/components/prose'
import { Button } from '#/components/ui/button'
import { ZipSearch } from '#/components/zip-search'
import { SITE } from '#/lib/site'

// Copy adapted from the old home page (docs/previous/index.md).
export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <div className="grid gap-12">
      <section className="grid gap-4">
        <h1 className="text-4xl font-semibold">
          Find the best home for your donations
        </h1>
        <p className="max-w-prose text-lg text-muted-foreground">
          See what organizations near you need right now, and bring your things
          where they will be used.
        </p>
        <ZipSearch />
      </section>

      <div className="grid max-w-prose gap-10">
        <Section title="Why donating your stuff matters">
          <p>
            Donating puts good items back into use. It is one of the best things
            you can do for the environment, with many times the impact of
            recycling.
          </p>
          <p>
            It also makes decluttering work. Selling takes time and effort, so
            unwanted things often stay in the attic, the garage, or on the
            shelf. When you give what you no longer need, you help people in
            your community and end up with fewer things and more good feelings.
          </p>
        </Section>

        <Section title="Why Donate Good Stuff?">
          <p>
            Our search does what a web search or a printed list cannot. Find
            organizations nearby that need exactly what you have. Search by
            item, by category, or by organizations that pick up. Results come
            sorted by distance, so you spend the least time (and fuel) to do
            good.
          </p>
          <p>
            Each organization says clearly what it accepts, so you know your
            items are needed and will be put to good use. We have connected
            donors and organizations since {SITE.connectingSince}.
          </p>
          <p>
            <Link to="/what-we-do" className="underline">
              What we do
            </Link>{' '}
            ·{' '}
            <Link to="/how-to-donate" className="underline">
              How to donate
            </Link>
          </p>
        </Section>

        <Section title="It started with a family's things">
          <p>
            Our founder, {SITE.founderFirstName}, and her mother were looking
            for new homes for sentimental and useful items after several family
            members passed away. It was hard and slow. She saw the need for an
            easier way and created Donate Good Stuff.{' '}
            <Link to="/our-story" className="underline">
              Read our story
            </Link>
          </p>
        </Section>

        <Section title="Support our work">
          <p>
            We are an all-volunteer organization and run entirely on donations.
            Every gift keeps the search free for donors and nonprofits.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <a
                href={SITE.donateUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                Give now
              </a>
            </Button>
            <Button asChild variant="outline">
              <Link to="/support">Other ways to help</Link>
            </Button>
          </div>
        </Section>

        <Section title="Are you a nonprofit?">
          <p>
            List what your organization needs, for free, and let donors nearby
            find you.
          </p>
          <Button asChild variant="outline" className="justify-self-start">
            <Link to="/nonprofits">For nonprofits</Link>
          </Button>
        </Section>
      </div>
    </div>
  )
}
