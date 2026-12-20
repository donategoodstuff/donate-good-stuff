import { Link, createFileRoute } from '@tanstack/react-router'
import { ContentPage, Section } from '#/components/prose'
import { SITE } from '#/lib/site'

// Copy adapted from docs/previous/unlisted/what-we-do.md.
export const Route = createFileRoute('/what-we-do')({
  head: () => ({ meta: [{ title: 'What we do · Donate Good Stuff' }] }),
  component: WhatWeDoPage,
})

function WhatWeDoPage() {
  return (
    <ContentPage title="What we do" lead={SITE.mission}>
      <Section title="Our vision">
        <p>{SITE.vision}</p>
      </Section>
      <Section title="Our values">
        <ul className="list-disc pl-5">
          {SITE.values.map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      </Section>
      <Section title="Are we a 501(c)(3) nonprofit?">
        <p>
          Yes. We have had IRS 501(c)(3) status since {SITE.since501c3}. Our EIN
          is {SITE.ein}. You can find us on{' '}
          <a
            href={SITE.guidestarUrl}
            className="underline"
            target="_blank"
            rel="noreferrer noopener"
          >
            GuideStar
          </a>{' '}
          and{' '}
          <a
            href={SITE.charityNavigatorUrl}
            className="underline"
            target="_blank"
            rel="noreferrer noopener"
          >
            Charity Navigator
          </a>
          .
        </p>
      </Section>
      <Section title={`Why are we also known as "${SITE.legalName}"?`}>
        <p>
          {SITE.legalName} is our original and legal name. We changed our public
          name in 2019 to better reflect our mission.
        </p>
      </Section>
      <p>
        <Link to="/search" className="underline">
          I have stuff to donate
        </Link>
      </p>
    </ContentPage>
  )
}
