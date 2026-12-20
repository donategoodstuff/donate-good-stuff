import { createFileRoute } from '@tanstack/react-router'
import { HandHeart, Handshake, Mail, Users } from 'lucide-react'
import { ContentPage, Panel, Section } from '#/components/prose'
import { Button } from '#/components/ui/button'
import { SITE } from '#/lib/site'

// Copy: old Support Our Work, Donate, Sponsorship and Volunteer pages, word for
// word (docs/previous/supportourwork/*.md). Omissions: docs/copy-review.md.
export const Route = createFileRoute('/support')({
  head: () => ({ meta: [{ title: 'Support our work · Donate Good Stuff' }] }),
  component: SupportPage,
})

function SupportPage() {
  return (
    <ContentPage title="Support Our Work" lead="Together we do more!">
      <div className="grid gap-2 text-lg">
        <p>
          Whether you are an individual who wants to contribute or a community
          partner who wants to sponsor our work, we appreciate your help so we
          can do more good on the planet.
        </p>
        <p>Thank you for your support!</p>
        <p className="text-base text-muted-foreground">
          Donate Good Stuff is a 501c3 charitable organization
        </p>
      </div>

      <Panel id="donate">
        <Section title="Donate" icon={HandHeart}>
          <p>
            We use Zeffy, which has no processing fees so you can choose to have
            100% of your donation go toward doing good.
          </p>
          <Button
            asChild
            variant="donate"
            size="lg"
            className="justify-self-start"
          >
            <a
              href={SITE.supportDonateUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              Support DGS
            </a>
          </Button>
          <div className="grid gap-1 pt-2">
            <p className="flex items-center gap-2 font-semibold">
              <Mail className="size-4 text-primary" aria-hidden /> Send a check
            </p>
            <address className="not-italic text-muted-foreground">
              Mail to:
              {SITE.mailingAddress.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </address>
          </div>
        </Section>
      </Panel>

      <Panel id="sponsor">
        <Section title="Sponsor Us" icon={Handshake}>
          <p>
            When you sponsor us, we form a partnership that helps us both meet
            our mission.
          </p>
          <p>You reach the people you want to serve.</p>
          <p>
            We can get donations where they are needed....and do more good on
            the planet.
          </p>
          <p>Thank you for your support!</p>
          <Button asChild variant="outline" className="justify-self-start">
            <a href={`mailto:${SITE.contactEmail}?subject=Sponsorship`}>
              Sponsor Now
            </a>
          </Button>
        </Section>
      </Panel>

      <Panel id="volunteer">
        <Section title="Volunteer" icon={Users}>
          <p className="font-medium">
            Volunteer for one-time events &amp; opportunities
          </p>
          <ul className="list-disc pl-5">
            <li>Eco Fair - St. Paul</li>
            <li>MN State Fair Eco Experience</li>
          </ul>
          <p className="font-medium">Ongoing volunteer jobs</p>
          <ul className="list-disc pl-5">
            <li>Research &amp; Blog Writing</li>
            <li>Grant Research &amp; Writing</li>
            <li>Research - nonprofits registrations</li>
          </ul>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild variant="outline">
              <a
                href={SITE.volunteerMatchUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                View Opportunities
              </a>
            </Button>
            <Button asChild variant="ghost">
              <a href={`mailto:${SITE.contactEmail}?subject=Volunteering`}>
                Contact us
              </a>
            </Button>
          </div>
        </Section>
      </Panel>
    </ContentPage>
  )
}
