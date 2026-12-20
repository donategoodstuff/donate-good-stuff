import { createFileRoute } from '@tanstack/react-router'
import { ContentPage, Section } from '#/components/prose'
import { Button } from '#/components/ui/button'
import { SITE } from '#/lib/site'

// Copy adapted from docs/previous/supportourwork/*.md.
export const Route = createFileRoute('/support')({
  head: () => ({ meta: [{ title: 'Support our work · Donate Good Stuff' }] }),
  component: SupportPage,
})

function SupportPage() {
  return (
    <ContentPage
      title="Support our work"
      lead="Together we do more. When you give, we get more donations to great nonprofits and do more good for the planet."
    >
      <p className="text-sm text-muted-foreground">
        {SITE.name} is a 501(c)(3) charitable organization (EIN {SITE.ein}).
      </p>

      <Section title="Donate" id="donate">
        <p>
          We use Zeffy, which charges no processing fees, so 100% of your gift
          goes to our work.
        </p>
        <Button asChild className="justify-self-start">
          <a href={SITE.donateUrl} target="_blank" rel="noreferrer noopener">
            Give with Zeffy
          </a>
        </Button>
        <p>Or mail a check to:</p>
        <address className="not-italic">
          {SITE.mailingAddress.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </address>
      </Section>

      <Section title="Become a sponsor" id="sponsor">
        <p>
          We are looking for a small number of businesses that share our mission
          to be sustaining sponsors. A sponsorship helps us both: you reach the
          people you want to serve, and we get more donations where they are
          needed.
        </p>
        <p>
          <a
            href={`mailto:${SITE.contactEmail}?subject=Sponsorship`}
            className="underline"
          >
            Email us about sponsoring
          </a>
        </p>
      </Section>

      <Section title="Volunteer" id="volunteer">
        <p>
          We are all volunteers. Ongoing roles include research and blog
          writing, grant research and writing, and researching nonprofits to add
          to the directory. We also need help at events.
        </p>
        <p>
          <a
            href={`mailto:${SITE.contactEmail}?subject=Volunteering`}
            className="underline"
          >
            Email us about volunteering
          </a>
        </p>
      </Section>
    </ContentPage>
  )
}
