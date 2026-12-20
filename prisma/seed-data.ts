// Invented example data for local dev and staging. No real organizations or people.
// Zip centroids are approximate. The full US table comes from the Census ZCTA
// gazetteer (separate loader, not seeded here).

export const ZIPS: Array<
  [zip: string, city: string, lat: number, lng: number]
> = [
  ['55101', 'Saint Paul', 44.9512, -93.0901],
  ['55102', 'Saint Paul', 44.932, -93.122],
  ['55103', 'Saint Paul', 44.963, -93.122],
  ['55104', 'Saint Paul', 44.9535, -93.1585],
  ['55105', 'Saint Paul', 44.9346, -93.1652],
  ['55106', 'Saint Paul', 44.968, -93.05],
  ['55108', 'Saint Paul', 44.982, -93.175],
  ['55113', 'Roseville', 45.013, -93.1565],
  ['55116', 'Saint Paul', 44.914, -93.172],
  ['55117', 'Saint Paul', 44.993, -93.107],
  ['55119', 'Saint Paul', 44.94, -93.01],
  ['55125', 'Woodbury', 44.9195, -92.944],
  ['55401', 'Minneapolis', 44.9847, -93.2702],
  ['55403', 'Minneapolis', 44.972, -93.287],
  ['55404', 'Minneapolis', 44.9637, -93.2617],
  ['55405', 'Minneapolis', 44.97, -93.305],
  ['55406', 'Minneapolis', 44.938, -93.221],
  ['55407', 'Minneapolis', 44.937, -93.254],
  ['55408', 'Minneapolis', 44.9468, -93.2862],
  ['55409', 'Minneapolis', 44.927, -93.282],
  ['55411', 'Minneapolis', 44.999, -93.3],
  ['55413', 'Minneapolis', 44.998, -93.255],
  ['55414', 'Minneapolis', 44.979, -93.227],
  ['55417', 'Minneapolis', 44.905, -93.236],
  ['55420', 'Bloomington', 44.836, -93.276],
  ['55431', 'Bloomington', 44.828, -93.312],
  ['55305', 'Minnetonka', 44.955, -93.43],
  ['55369', 'Maple Grove', 45.093, -93.442],
  ['55033', 'Hastings', 44.722, -92.88],
  ['55901', 'Rochester', 44.06, -92.5],
  ['55802', 'Duluth', 46.783, -92.105],
  ['56301', 'Saint Cloud', 45.54, -94.18],
]

type Hours = Array<[day: number, opens: string, closes: string]>
const WEEKDAYS_9_5: Hours = [1, 2, 3, 4, 5].map((d) => [d, '09:00', '17:00'])
const WEEKDAYS_PLUS_SAT: Hours = [...WEEKDAYS_9_5, [6, '10:00', '14:00']]
const EVENINGS: Hours = [2, 3, 4].map((d) => [d, '16:00', '20:00'])

export type SeedListing = {
  title: string
  description: string
  categories: Array<string>
  quantity?: number
  /** Days from now. Negative = already expired. Omit for an ongoing need. */
  expiresInDays?: number
}

export type SeedOrg = {
  name: string
  zip: string
  address: string
  status: 'PENDING' | 'APPROVED' | 'SUSPENDED'
  mission: string
  mailIn?: boolean
  pickup?: boolean
  byAppointment?: boolean
  hours?: Hours
  causes: Array<string>
  listings: Array<SeedListing>
}

export const ORGS: Array<SeedOrg> = [
  {
    name: 'Example Family Shelter',
    zip: '55104',
    address: '1200 University Ave W',
    status: 'APPROVED',
    mission: 'Emergency shelter and support for families with children.',
    hours: WEEKDAYS_PLUS_SAT,
    causes: ['Homelessness', 'Children and Youth'],
    listings: [
      {
        title: 'Winter coats for kids',
        description: 'Sizes infant to 14/16. Clean, zippers working, no rips.',
        categories: ['Clothing', 'Infants and Children'],
      },
      {
        title: 'Twin sheets and blankets',
        description: 'New or gently used. Washed, no stains.',
        categories: ['Household'],
      },
    ],
  },
  {
    name: 'Example Animal Rescue',
    zip: '55408',
    address: '3000 Hennepin Ave',
    status: 'APPROVED',
    mission: 'Foster-based rescue for dogs and cats.',
    pickup: true,
    hours: EVENINGS,
    causes: ['Animals'],
    listings: [
      {
        title: 'Pet carriers and crates',
        description: 'Any size, latches must work.',
        categories: ['Animals'],
      },
      {
        title: 'Old towels',
        description: 'Used for bedding at foster homes. Any condition.',
        categories: ['Animals', 'Household'],
      },
    ],
  },
  {
    name: 'Example Music Library',
    zip: '55125',
    address: '800 Radio Dr',
    status: 'APPROVED',
    mission: 'Lends instruments to students who cannot afford them.',
    mailIn: true,
    byAppointment: true,
    causes: ['Arts and Culture', 'Education'],
    listings: [
      {
        title: 'Band instruments',
        description: 'Flutes, clarinets, trumpets, trombones. Repairs are OK.',
        categories: ['Musical Instruments', 'Education'],
      },
      {
        title: 'Sheet music',
        description: 'Beginner and intermediate band and piano books.',
        categories: ['Musical Instruments'],
      },
    ],
  },
  {
    name: 'Example Food Shelf',
    zip: '55101',
    address: '10 E 4th St',
    status: 'PENDING',
    mission: 'Neighborhood food shelf. Waiting for admin approval.',
    hours: WEEKDAYS_9_5,
    causes: ['Poverty'],
    listings: [
      {
        title: 'Canned protein',
        description: 'Tuna, chicken, beans. Not expired.',
        categories: ['Food'],
      },
    ],
  },
  {
    name: 'Example Youth Center',
    zip: '55411',
    address: '1500 Penn Ave N',
    status: 'APPROVED',
    mission: 'After-school programs and sports for teens.',
    hours: [
      [1, '14:00', '19:00'],
      [2, '14:00', '19:00'],
      [3, '14:00', '19:00'],
      [4, '14:00', '19:00'],
      [5, '14:00', '19:00'],
    ],
    causes: ['Children and Youth', 'Education'],
    listings: [
      {
        title: 'Basketballs and soccer balls',
        description: 'Must hold air.',
        categories: ['Sports and Recreation'],
      },
      {
        title: 'School supplies',
        description: 'Backpacks, notebooks, calculators.',
        categories: ['Education', 'Office Supplies'],
        expiresInDays: 45,
      },
      {
        title: 'Laptops for homework',
        description:
          'Drive for last fall. Expired listing: should not appear in search.',
        categories: ['Electronics'],
        expiresInDays: -30,
      },
    ],
  },
  {
    name: 'Example Refugee Welcome',
    zip: '55106',
    address: '900 Payne Ave',
    status: 'APPROVED',
    mission: 'Furnishes first apartments for newly arrived refugee families.',
    pickup: true,
    hours: WEEKDAYS_9_5,
    causes: ['International', 'Human Rights'],
    listings: [
      {
        title: 'Beds, dressers and kitchen tables',
        description: 'Solid wood or metal frames. No mattresses.',
        categories: ['Furniture'],
      },
      {
        title: 'Kitchen starter sets',
        description: 'Pots, pans, dishes, utensils.',
        categories: ['Household'],
        quantity: 25,
      },
    ],
  },
  {
    name: 'Example Senior Services',
    zip: '55113',
    address: '2660 Civic Center Dr',
    status: 'APPROVED',
    mission: 'Helps older adults live safely at home.',
    hours: WEEKDAYS_9_5,
    causes: ['Elderly', 'Health'],
    listings: [
      {
        title: 'Walkers, canes and wheelchairs',
        description: 'Clean and working. Brakes must hold.',
        categories: ['Health and Medical'],
      },
      {
        title: 'Large-print books',
        description: 'Fiction and puzzle books.',
        categories: ['Education', 'Other'],
      },
    ],
  },
  {
    name: 'Example Tool Library',
    zip: '55406',
    address: '3800 E Lake St',
    status: 'APPROVED',
    mission: 'Lends tools so neighbors can repair instead of replace.',
    hours: WEEKDAYS_PLUS_SAT,
    causes: ['Environment', 'Economic Independence'],
    listings: [
      {
        title: 'Hand tools and power drills',
        description: 'Working condition. Batteries and chargers included.',
        categories: ['Renovation and Repair'],
      },
      {
        title: 'Push lawn mowers',
        description: 'Reel or gas, must start.',
        categories: ['Lawn and Garden'],
      },
    ],
  },
  {
    name: "Example Women's Center",
    zip: '55404',
    address: '2400 Park Ave',
    status: 'APPROVED',
    mission: 'Shelter and services for women leaving violence and trafficking.',
    hours: WEEKDAYS_9_5,
    causes: ['Violence and Abuse', 'Human Trafficking'],
    listings: [
      {
        title: "Women's winter coats",
        description: 'All sizes, especially plus sizes.',
        categories: ['Clothing'],
      },
      {
        title: 'Personal care items',
        description:
          'New, unopened shampoo, soap, deodorant, menstrual products.',
        categories: ['Health and Medical', 'Household'],
      },
    ],
  },
  {
    name: 'Example Diaper Bank',
    zip: '55420',
    address: '8000 Lyndale Ave S',
    status: 'APPROVED',
    mission: 'Distributes diapers and baby gear through partner agencies.',
    mailIn: true,
    hours: [
      [2, '10:00', '16:00'],
      [4, '10:00', '16:00'],
    ],
    causes: ['Children and Youth', 'Poverty'],
    listings: [
      {
        title: 'Diapers and wipes',
        description: 'Opened packs welcome. All sizes, especially 5 and 6.',
        categories: ['Infants and Children'],
      },
      {
        title: 'Car seats (unexpired)',
        description: 'Never in a crash, not expired, all parts included.',
        categories: ['Infants and Children'],
      },
    ],
  },
  {
    name: 'Example Computer Reuse',
    zip: '55413',
    address: '1100 Central Ave NE',
    status: 'APPROVED',
    mission: 'Refurbishes computers for students and job seekers.',
    pickup: true,
    hours: WEEKDAYS_9_5,
    causes: ['Science and Technology', 'Economic Independence'],
    listings: [
      {
        title: 'Laptops and desktops',
        description: 'Under 8 years old. We wipe all drives.',
        categories: ['Electronics'],
      },
      {
        title: 'Monitors, keyboards and mice',
        description: 'Working, with cables.',
        categories: ['Electronics', 'Office Supplies'],
      },
    ],
  },
  {
    name: 'Example Art Supply Exchange',
    zip: '55414',
    address: '400 SE 14th Ave',
    status: 'APPROVED',
    mission: 'Keeps art supplies out of the landfill and in classrooms.',
    hours: [
      [3, '12:00', '18:00'],
      [6, '10:00', '15:00'],
    ],
    causes: ['Arts and Culture', 'Environment'],
    listings: [
      {
        title: 'Yarn, fabric and paint',
        description: 'Partial skeins and half-used paint are fine.',
        categories: ['Creative Arts'],
      },
    ],
  },
  {
    name: 'Example Medical Supply Recovery',
    zip: '55901',
    address: '200 1st St SW',
    status: 'APPROVED',
    mission: 'Ships unused medical supplies to clinics that need them.',
    mailIn: true,
    hours: WEEKDAYS_9_5,
    causes: ['Health', 'International'],
    listings: [
      {
        title: 'Unopened medical supplies',
        description:
          'Gauze, gloves, syringes, ostomy supplies. Sealed and unexpired.',
        categories: ['Health and Medical'],
      },
    ],
  },
  {
    name: 'Example Northland Shelter',
    zip: '55802',
    address: '100 W Superior St',
    status: 'APPROVED',
    mission:
      'Shelter in Duluth. Far from the Twin Cities: tests the distance limit.',
    hours: WEEKDAYS_9_5,
    causes: ['Homelessness'],
    listings: [
      {
        title: 'Winter coats and boots',
        description: 'Adult sizes.',
        categories: ['Clothing'],
      },
    ],
  },
  {
    name: 'Example Bike Co-op',
    zip: '55407',
    address: '2800 Chicago Ave',
    status: 'APPROVED',
    mission: 'Teaches bike repair and gives bikes to people who need them.',
    hours: WEEKDAYS_PLUS_SAT,
    causes: ['Environment', 'Economic Independence'],
    listings: [
      {
        title: 'Bicycles in any condition',
        description: 'Adult and kids bikes. Parts bikes welcome.',
        categories: ['Sports and Recreation', 'Vehicles'],
      },
    ],
  },
  {
    name: 'Example Suspended Org',
    zip: '55102',
    address: '500 W 7th St',
    status: 'SUSPENDED',
    mission: 'Suspended by an admin: should never appear in search.',
    hours: WEEKDAYS_9_5,
    causes: ['Other'],
    listings: [
      {
        title: 'Winter coats',
        description: 'Should be hidden.',
        categories: ['Clothing'],
      },
    ],
  },
  {
    name: 'Example Office Reuse',
    zip: '55305',
    address: '12000 Wayzata Blvd',
    status: 'APPROVED',
    mission: 'Moves surplus office furniture to nonprofits.',
    pickup: true,
    byAppointment: true,
    causes: ['Environment'],
    listings: [
      {
        title: 'Office chairs and desks',
        description: 'Ergonomic chairs especially.',
        categories: ['Office Supplies', 'Furniture'],
      },
    ],
  },
]

export const NOMINATIONS = [
  {
    orgName: 'Example Community Fridge',
    city: 'Minneapolis',
    state: 'MN',
    zip: '55407',
    nominatorEmail: 'donor@example.com',
    nominatorFirstName: 'Dee',
  },
  {
    orgName: 'Example Library Friends',
    city: 'Saint Paul',
    state: 'MN',
    zip: '55105',
    nominatorEmail: 'reader@example.com',
  },
]
