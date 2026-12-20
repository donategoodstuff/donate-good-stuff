import { Link, createFileRoute } from '@tanstack/react-router'
import { BadgeCheck, Compass, Eye, HeartHandshake, Tag } from 'lucide-react'
import { ContentPage, Panel, Section } from '#/components/prose'
import { Button } from '#/components/ui/button'
import { SITE } from '#/lib/site'

// Copy: old What We Do page, word for word (docs/previous/unlisted/what-we-do.md).
// Omissions and questions for Jen: docs/copy-review.md.
export const Route = createFileRoute('/what-we-do')({
  head: () => ({ meta: [{ title: 'What we do · Donate Good Stuff' }] }),
  component: WhatWeDoPage,
})

function WhatWeDoPage() {
  return (
    <ContentPage title="What does Donate Good Stuff do?">
      {/* Privacy-enhanced embed: no YouTube cookies until the video is played. */}
      <div className="aspect-video overflow-hidden rounded-[calc(var(--radius)*1.5)] border bg-muted shadow-sm">
        <iframe
          className="size-full"
          src={`https://www.youtube-nocookie.com/embed/${SITE.youtubeVideoId}`}
          title="What does Donate Good Stuff do?"
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel tone="green" className="grid gap-2">
          <Section title="Our Mission:" icon={Compass}>
            <p className="text-lg font-medium">
              We help you find the best home for your donation items.
            </p>
          </Section>
        </Panel>
        <Panel tone="green" className="grid gap-2">
          <Section title="Our Vision:" icon={Eye}>
            <p className="text-lg font-medium">
              To Create a more connected, generous, and greener world
            </p>
          </Section>
        </Panel>
      </div>

      <Section title="Our Value Pillars:" icon={HeartHandshake}>
        <ul className="grid gap-1">
          <li>Our choices positively impact the wellbeing of our planet.</li>
          <li>Our interactions further equity and mutual dignity.</li>
        </ul>
      </Section>

      <Section title="Are we a 501c3 Nonprofit?" icon={BadgeCheck}>
        <p>Yes, we are. We have had IRS 501c3 status since 2013.</p>
        <p>Our IRS Identification number (EIN) is: {SITE.ein}</p>
        <p>
          We are recognized by{' '}
          <a
            href={SITE.guidestarUrl}
            className="text-primary underline"
            target="_blank"
            rel="noreferrer noopener"
          >
            GuideStar
          </a>{' '}
          and{' '}
          <a
            href={SITE.charityNavigatorUrl}
            className="text-primary underline"
            target="_blank"
            rel="noreferrer noopener"
          >
            Charity Navigator
          </a>
          .
        </p>
      </Section>

      <Section title={'Why are we also known as "Hero Search"?'} icon={Tag}>
        <p>
          Hero Search is our organization's original and legal name. We changed
          it in 2019 to better reflect our mission.
        </p>
      </Section>

      <Button asChild size="lg" className="justify-self-start">
        <Link to="/search">I have stuff to donate</Link>
      </Button>
    </ContentPage>
  )
}
