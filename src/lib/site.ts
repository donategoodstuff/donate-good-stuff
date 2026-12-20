// Organization facts used across the content pages. Edit here, not in pages.
// Source: docs/previous (old donategoodstuff.org, scraped 2026-12-20).
// Jen should confirm each value before launch (open questions: docs/copy-review.md).

export const SITE = {
  name: 'Donate Good Stuff',
  legalName: 'Hero Search',
  ein: '46-2583554',
  /** Old site says 2013; IRS data shows a 2017-07-01 ruling date. Confirm with Jen. */
  since501c3: 2013,
  connectingSince: 2014,
  founderFirstName: 'Jennifer',
  mission: 'We help you find the best home for your donation items.',
  vision: 'A more connected, generous, and greener world.',
  values: [
    'Our choices positively impact the wellbeing of our planet.',
    'Our interactions further equity and mutual dignity.',
  ],
  /** Zeffy charges no fees, so 100% of a gift reaches the org. ("Give now" link on the old home page.) */
  donateUrl:
    'https://www.zeffy.com/donation-form/help-us-keep-bringing-donations-and-people-together',
  /** Old site's "Support DGS" button on the Support Our Work page (a second Zeffy link). */
  supportDonateUrl:
    'https://www.zeffy.com/en-US/fundraising/6023b0b1-9f2d-4a4a-a771-968444ad563c',
  volunteerMatchUrl: 'https://www.volunteermatch.org/search/org836901.jsp',
  /** "What does Donate Good Stuff do?" video on the old What We Do page. */
  youtubeVideoId: 'rIShwOQU8LA',
  contactEmail: 'Jennifervl@donategoodstuff.org',
  mailingAddress: [
    'Donate Good Stuff',
    '1769 Lexington Ave N, #109',
    'Roseville, MN 55113',
  ],
  guidestarUrl: 'https://www.guidestar.org/profile/46-2583554',
  charityNavigatorUrl: 'https://www.charitynavigator.org/ein/462583554',
} as const
