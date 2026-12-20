// Reference data for categories and cause areas.
// Categories: the old Caspio search dropdown, cleaned up (combined values split,
// "Animal Related" merged into "Animals"). See docs/previous/donate-stuff/index.md.
// Cause areas: the 17 checkboxes on the old org signup form
// (docs/previous/unlisted/register-your-organization.md). "GLBT" renamed "LGBTQ+".

export const CATEGORIES = [
  'Animals',
  'Appliances',
  'Clothing',
  'Creative Arts',
  'Education',
  'Electronics',
  'Food',
  'Furniture',
  'Health and Medical',
  'Household',
  'Infants and Children',
  'Lawn and Garden',
  'Musical Instruments',
  'Office Supplies',
  'Renovation and Repair',
  'Sports and Recreation',
  'Vehicles',
  'Other',
] as const

export const CAUSE_AREAS = [
  'Animals',
  'Arts and Culture',
  'Children and Youth',
  'Economic Independence',
  'Education',
  'Elderly',
  'Emergency Aid',
  'Environment',
  'LGBTQ+',
  'Health',
  'Homelessness',
  'Human Rights',
  'Human Trafficking',
  'International',
  'Poverty',
  'Science and Technology',
  'Violence and Abuse',
  'Other',
] as const

export function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/\+/g, '-plus')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
