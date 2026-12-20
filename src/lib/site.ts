// Organization facts used across the content pages. Edit here, not in pages.
// Source: docs/previous (old donategoodstuff.org, scraped 2026-12-20).
// Jen should confirm each value before launch.

export const SITE = {
  name: 'Donate Good Stuff',
  legalName: 'Hero Search',
  ein: '46-2583554',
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
  contactEmail: 'Jennifervl@donategoodstuff.org',
  mailingAddress: [
    'Donate Good Stuff',
    '1769 Lexington Ave N, #109',
    'Roseville, MN 55113',
  ],
  guidestarUrl: 'https://www.guidestar.org/profile/46-2583554',
  charityNavigatorUrl: 'https://www.charitynavigator.org/ein/462583554',
} as const
