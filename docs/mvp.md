# Donate Good Stuff — MVP spec

Decided 2026-12-20 in a grilling session. Source material: [docs/previous/](previous/README.md), a text scrape of the current donategoodstuff.org (Weebly pages plus embedded Caspio database apps).

## Goal

Rebuild donategoodstuff.org. The core is unchanged: **a donor finds the nearest nonprofit that needs the item they have.** Nonprofits register, list what they need, and keep their drop-off details current.

The rebuild takes over the donategoodstuff.org domain. The existing nonprofit directory moves over from Caspio.

## Users and roles

| Role             | Account                          | Can do                                                                                                                   |
| ---------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Donor            | none (anonymous)                 | Search, view org profiles, nominate an org                                                                               |
| Nonprofit member | email + password (Supabase Auth) | Register an org, manage its profile and listings, invite members                                                         |
| Platform admin   | email + password, `role = ADMIN` | Approve/reject/suspend orgs, work the nomination queue, manage users, edit any org or listing, see the stale-data report |

A user can belong to more than one org (membership table). An org has one or more members; the first member is the `OWNER`.

## In the MVP

### Donor

- **Search.** Zip (required), distance (default 25 mi, adjustable), optional "use my location" (browser geolocation).
  Filters: item text, category, organization name, pickup available.
- **Item match.** Postgres full-text search over listing title, description and category names, with stemming. Ranked by distance, then text rank.
- **Mail-in orgs** show in every search, whatever the distance, in their own group.
- **Org profile page** at `/orgs/:slug`: mission, address, hours, "open now", drop-off by appointment, mail-in, pickup, cause tags, current listings.
- **Nominate an organization** form.

### Nonprofit member

- **Register an org.** EIN required. New orgs start `PENDING` and do not show in search.
- **Profile.** Contact, address, hours per weekday (open/close), flags: by appointment, mail-in accepted, pickup available. Cause-area tags.
- **Listings.** Title (the item), description, one or more categories, optional quantity, optional expiry date. No expiry = ongoing need. Expired listings drop out of search.
- **Members.** Owner invites others by email.
- After approval, edits go live at once (no re-review).

### Platform admin

- **Org queue.** `PENDING → APPROVED | REJECTED`; any time: `SUSPENDED`. Approve/reject sends an email to the org.
- **Nomination queue.** `NEW → CONTACTED → REGISTERED | DECLINED`, admin notes, contacted date, optional link to the org that registered. No automatic email to the nominated org.
- **Users.** List and search; disable/enable; grant/revoke admin. No impersonation.
- **Edit** any org or listing.
- **Stale-data report.** Orgs not updated in 12 months, oldest first. No automatic action.

### Content pages

About (home), What We Do, Founder, How to Donate, Nonprofits landing, Support Us (links out to the existing Zeffy donation form). Copy comes from `docs/previous/`.

### Email (Resend)

1. Org approved / rejected → org members.
2. Member invite → invitee.
3. New org registered / new nomination → admins.

Supabase Auth sends signup confirmation and password reset.

### Old URLs

301 redirect map from old `.html` paths to new routes, for example `/donate-stuff.html → /search`, `/nonprofits.html → /nonprofits`. Blog URLs are redirected when the blog moves (phase 2).

## Not in the MVP (phase 2+)

Blog migration · events and Eco Fair pages · store · donor accounts, donation history, alerts · volunteer portal · search synonyms ("flute" → "instrument") · auto-hide stale listings + "still need this?" emails · magic-link sign-in · admin audit log.

## Domain model (sketch)

```
Profile            id (= auth.users.id), email, firstName, lastName,
                   role USER|ADMIN, status ACTIVE|DISABLED
Organization       id, slug, name, ein, mission, website, email, phone,
                   address, city, state, zip, location geography(Point,4326),
                   status PENDING|APPROVED|REJECTED|SUSPENDED, statusReason,
                   byAppointment, mailIn, pickup, approvedAt, updatedAt
OrganizationHours  organizationId, dayOfWeek 0–6, opensAt, closesAt
Membership         userId, organizationId, role OWNER|MEMBER
Invitation         organizationId, email, role, tokenHash, invitedById,
                   expiresAt, acceptedAt
CauseArea          slug, name                (17 + Other, from the old signup form)
Category           slug, name, sortOrder, active   (admin-managed, ~18)
Listing            organizationId, title, description, quantity?,
                   expiresAt?, searchVector (tsvector)
ListingCategory    listingId, categoryId
OrganizationCause  organizationId, causeAreaId
Nomination         orgName, website, address, city, state, zip,
                   nominator name/email/phone,
                   status NEW|CONTACTED|REGISTERED|DECLINED,
                   contactedAt, adminNotes, organizationId?
ZipCode            zip, city, state, location geography(Point,4326)
                   (US Census ZCTA gazetteer)
```

Old Caspio fields that map in: see the org form in [docs/previous/unlisted/register-your-organization.md](previous/unlisted/register-your-organization.md) and the search form in [docs/previous/donate-stuff/index.md](previous/donate-stuff/index.md).

## Architecture

- **App:** TanStack Start (React), shadcn/ui, Tailwind. Deployed on Vercel.
- **Data:** Supabase Postgres with PostGIS. Prisma owns the schema and migrations.
- **Access:** every read and write goes through TanStack Start server functions with checks in code. Row-level security is on with no policies for app tables, so the public Supabase Data API cannot touch them.
- **Auth:** Supabase Auth, email + password, cookie session via `@supabase/ssr`.
- **Environments:** local Supabase (CLI + Docker) for dev · hosted staging (Vercel previews use it) · production at launch.
- **Tests:** Vitest for search, permissions and the import mapping. One Playwright smoke test of the core loop: register org → admin approves → post listing → donor finds it by zip.
- **Config:** env vars only, `.env.example` committed. No project IDs in code.

## Data and privacy

- The Caspio export holds real contact names, emails and phones. It is read from a gitignored `data/import/` folder and never committed.
- Seed data is invented.

## Ownership and handover

- Code: MIT, `Copyright (c) 2026 Jack Sloan`. Built for Hero Search (Donate Good Stuff), Jen's 501(c)(3).
- GitHub: org `donategoodstuff`. Jen becomes an owner at handover.
- Supabase: org "Donate Good Stuff" holds staging. Production is created on Jen's account at launch.
- Vercel: project in Jack's team now, moved to a team Jen owns at launch. Jen to confirm Hobby-plan use is allowed for the org.

## Waiting on Jen

1. Caspio CSV export: organizations, listings, categories, nominations.
2. DNS records for Resend (SPF/DKIM) on donategoodstuff.org.
3. DNS cutover to Vercel at launch.
4. Owner roles on GitHub, Supabase and Vercel.
