import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ClipboardList,
  HandHeart,
  Leaf,
  MapPin,
  PackageOpen,
  Search,
  Sparkles,
  Users,
} from 'lucide-react'
import { IconBadge, Panel, Section } from '#/components/prose'
import { Button } from '#/components/ui/button'
import { CircleFrames } from '#/components/circle-frames'
import { ZipSearch } from '#/components/zip-search'
import { SITE } from '#/lib/site'

// Copy: old home page, word for word (docs/previous/index.md).
// Omissions and questions for Jen: docs/copy-review.md.
export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <div className="grid gap-16 md:gap-20">
      {/* Hero: circle frames (logo motif). */}
      <section className="relative overflow-hidden rounded-[calc(var(--radius)*2.5)] bg-secondary px-6 py-10 md:px-12 md:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-16 -left-10 size-48 rounded-full bg-brand-light/15"
        />
        <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="grid max-w-3xl gap-5">
            <h1 className="text-4xl leading-tight font-semibold md:text-6xl">
              Find the best home for your donations
            </h1>
            <p className="text-xl text-secondary-foreground">
              Find out what organizations near you need right now
            </p>
            <ZipSearch submitLabel="I have stuff to donate" />
          </div>
          <CircleFrames className="order-first justify-self-center lg:order-none" />
        </div>
      </section>

      {/* How it works (new UI labels, see docs/copy-review.md) */}
      <section aria-label="How it works" className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Search, title: 'Search by ZIP and item' },
          { icon: ClipboardList, title: 'See what they need' },
          { icon: MapPin, title: 'Drop it off nearby' },
        ].map((step) => (
          <div key={step.title} className="flex items-center gap-3">
            <IconBadge icon={step.icon} size="lg" />
            <span className="text-lg font-medium">{step.title}</span>
          </div>
        ))}
      </section>

      {/* Volunteer-run note + give */}
      <Panel
        tone="cream"
        className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center"
      >
        <div className="grid gap-3">
          <p className="text-lg">
            We are an all-volunteer organization, so every bit of your support
            makes Donate Good Stuff a valuable resource for finding a place
            where your items are needed and valued. We truly value every donor
            and every dollar. Thank you for your support this year!
          </p>
          <p className="text-muted-foreground">
            SPONSORS - We are looking for a limited number of businesses aligned
            with our mission to serve as sustaining sponsors. Please{' '}
            <a
              href={`mailto:${SITE.contactEmail}`}
              className="text-primary underline"
            >
              contact us
            </a>
            .
          </p>
        </div>
        <Button asChild variant="donate" size="lg">
          <a href={SITE.donateUrl} target="_blank" rel="noreferrer noopener">
            <HandHeart aria-hidden /> Give now
          </a>
        </Button>
      </Panel>

      <div className="mx-auto grid w-full max-w-3xl gap-14">
        <Section title="Overwhelmed by too much stuff?" icon={PackageOpen}>
          <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            You are not alone
          </p>
          <p>
            Research shows that a majority of Americans are afraid to face the{' '}
            <a
              href="https://nypost.com/2022/05/04/9-steps-to-decluttering-your-home-in-minutes/"
              className="text-primary underline"
              target="_blank"
              rel="noreferrer noopener"
            >
              clutter in their homes
            </a>
            . Nearly half of homeowners say it’s a big cause of stress.
          </p>
          <p>
            But there is hope. Donating items can be both practical and
            rewarding.
          </p>
        </Section>

        <Section title="Why Donating Your Stuff Matters" icon={Leaf}>
          <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            Make a big impact
          </p>
          <p>
            Most people don't realize that donating puts good items back into
            use and is one of the best things you can do for the environment. In
            fact, it has multiple times the impact of recycling. Donating also
            results in more successful decluttering. Because selling requires
            more time and effort, it more often results in unwanted items
            staying in your attic, garage, or on your shelves. When you give
            what you no longer need, you help people in your community, leaving
            you with fewer things and more good feelings.
          </p>
          <Button asChild variant="outline" className="justify-self-start">
            <Link to="/search">Donate Good Stuff</Link>
          </Button>
        </Section>

        <Section title="Find the Best Home For Your Donations" icon={Sparkles}>
          <p>
            If you have tried to donate many different items, you know it can be
            a challenge.
          </p>
          <p>
            Donate Good Stuff was created from a personal desire to find a
            better solution for donating. The founder, Jennifer, and her mother
            were trying to find new homes for sentimental and useful items after
            several family members had passed. It was difficult and
            time-consuming. She saw the need for a better way to make donating
            easy and created Donate Good Stuff so anyone can find a good home
            for donations. (
            <Link to="/our-story" className="text-primary underline">
              Read our story HERE
            </Link>
            )
          </p>
        </Section>

        <Section title="Why Donate Good Stuff?" icon={Search}>
          <p>
            The DonateGoodStuff.org search does what a Google Search or
            published list cannot. Quickly find organizations nearby that need
            exactly what you have. Search by specific items or categories, or
            even by organizations that offer pick-up services. You'll
            automatically get a customized list based on what is closest so you
            can spend the least time (and fuel) to do good for your neighbors
            and the planet. Clear descriptions of what donations are accepted
            give you confidence that your items are needed and will be put to
            good use.
          </p>
          <p>
            Donate Good Stuff provides a quick solution for an easy and
            effective donation experience, no matter where you live. We have
            been making connections since 2014, and continue to match thousands
            of donors and organizations each year. We've made it our mission (
            <Link to="/what-we-do" className="text-primary underline">
              Read more HERE
            </Link>
            )
          </p>
        </Section>
      </div>

      {/* Support our work */}
      <section className="grid gap-6">
        <div className="mx-auto grid max-w-3xl gap-3 text-center">
          <h2 className="text-2xl font-semibold">Support Our Work</h2>
          <p className="text-lg">
            We run 100% on donations and volunteers. When we say 'you make this
            happen', we truly mean it. We wouldn't exist without your support.
          </p>
          <p className="text-muted-foreground">
            Become part of the Donate Good Stuff community today.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Panel className="grid content-start gap-3">
            <div className="flex items-center gap-3">
              <IconBadge icon={HandHeart} tone="amber" />
              <h3 className="text-2xl font-semibold">Give</h3>
            </div>
            <p>Your donation makes a difference in any amount.</p>
            <ul className="grid gap-1 text-muted-foreground">
              <li>$250 runs our search engine for a month.</li>
              <li>$1000 supports the annual Eco Fair</li>
              <li>$10,000 allows us to start on our mobile app</li>
            </ul>
            <p>Thank you for your support!</p>
            <Button asChild variant="donate" className="justify-self-start">
              <a
                href={SITE.donateUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                Donate
              </a>
            </Button>
          </Panel>
          <Panel className="grid content-start gap-3">
            <div className="flex items-center gap-3">
              <IconBadge icon={Users} />
              <h3 className="text-2xl font-semibold">Volunteer</h3>
            </div>
            <p>
              VIRTUAL VOLUNTEER opportunities include web research, blog and
              social writing, outreach with partners and organizations,
              volunteer management, and sponsorship outreach.
            </p>
            <p>
              <a
                href={`mailto:${SITE.contactEmail}`}
                className="text-primary underline"
              >
                Contact us
              </a>{' '}
              if you are looking for specific ways to volunteer.
            </p>
            <Button asChild variant="outline" className="justify-self-start">
              <a
                href={SITE.volunteerMatchUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                View Opportunities
              </a>
            </Button>
          </Panel>
        </div>
      </section>
    </div>
  )
}
