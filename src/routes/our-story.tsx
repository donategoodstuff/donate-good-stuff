import { createFileRoute } from '@tanstack/react-router'
import { ContentPage } from '#/components/prose'
import { SITE } from '#/lib/site'

// The founder's story, in her words, condensed from docs/previous/unlisted/founder.md.
// Jen to review before launch.
export const Route = createFileRoute('/our-story')({
  head: () => ({ meta: [{ title: 'Our story · Donate Good Stuff' }] }),
  component: OurStoryPage,
})

function OurStoryPage() {
  return (
    <ContentPage
      title="Our story"
      lead="There had to be a better way to donate my stuff… except there wasn't."
    >
      <div className="grid gap-4 leading-relaxed">
        <p>
          After several family members passed away, we had a lot of things to go
          through, and I didn't need it all. I wanted those things to have a new
          life and do good. I quickly found there was no easy way to search the
          many organizations that needed things, and I wasn't willing to hand
          everything to a donation center.
        </p>
        <p>
          So I created Donate Good Stuff, so others in the same situation would
          have a resource. I wanted donations to make a difference, not simply
          be resold, recycled, or thrown away. The search makes it easier to get
          your donations to the best possible place, and to see the direct
          impact of what you give.
        </p>
        <p>
          After four years of building Donate Good Stuff locally, in 2019 I left
          my corporate career to work on it. Our plan is to make it the #1
          resource in the U.S. for people with things to donate: expanding to
          new communities, adding features, helping organizations reach the
          people around them, and creating less waste.
        </p>
        <p>Thank you for being part of the Donate Good Stuff community!</p>
        <p className="font-medium">— {SITE.founderFirstName}, founder</p>
      </div>
    </ContentPage>
  )
}
