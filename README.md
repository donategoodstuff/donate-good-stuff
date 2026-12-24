# Donate Good Stuff

Rebuild of [donategoodstuff.org](https://www.donategoodstuff.org): find the nearest nonprofit that needs the item you have.

- **Spec:** [docs/mvp.md](docs/mvp.md)
- **Brand:** [docs/brand.md](docs/brand.md) · **Copy questions for Jen:** [docs/copy-review.md](docs/copy-review.md)
- **Old site, as text:** [docs/previous/](docs/previous/README.md) (reference only, not MIT)
- **Stack:** TanStack Start (React) · shadcn/ui · Tailwind v4 · Prisma 7 · Supabase (Postgres + PostGIS, Auth) · Vercel

## Status

Vanilla app. No branding yet.

| Area                                                                              | State |
| --------------------------------------------------------------------------------- | ----- |
| Sign up, sign in, sign out, password reset                                        | done  |
| Account page (name, password)                                                     | done  |
| Admin: users (search, make/remove admin, disable/enable)                          | done  |
| Domain schema + seed (orgs, listings, categories, nominations, zips)              | done  |
| Donor search (zip/location, distance, item, category, org, pickup; mail-in group) | done  |
| Org profile pages (listings, hours, open now)                                     | done  |
| Org registration, My organizations, admin approval queue                          | done  |
| Manage org: listings (add, edit, end, repost, delete) and profile                 | done  |
| Member invites (copyable link), members tab, nominations + admin queue            | done  |
| Old-URL 301 redirects; Playwright core-loop smoke test                            | done  |
| Content pages: home, What we do, Our story, How to donate, Support us             | done  |
| Brand pass: tokens, type, logo, warm pages, crisp tool screens                    | done  |
| Full US zip table (Census 2026 ZCTA Gazetteer, 33,791 zips): `pnpm db:zips`       | done  |
| Design picks: map of results, circle frames, back keeps the search, list fade     | done  |
| Resend emails; Caspio import; Jen photos and SVG; map tile provider               | next  |

## Local development

Needs Node 24, pnpm, Docker, and the Supabase CLI.

```bash
pnpm install
supabase start          # local Supabase on ports 54420–54429
pnpm env:local          # writes .env from `supabase status`
pnpm exec prisma migrate deploy
pnpm db:seed            # invented example data
pnpm db:zips            # every US zip centroid (downloads the Census file once)
pnpm dev                # http://localhost:3000
```

Local URLs: Studio http://127.0.0.1:54423 · Mailpit (auth emails) http://127.0.0.1:54424

**Local test accounts.** Local Supabase skips email confirmation. Any email in `BOOTSTRAP_ADMIN_EMAILS` (default `admin@example.com`) becomes an admin on first sign-in. These are local-only test values: sign up as `admin@example.com` / `local-dev-password` to get an admin.

### Scripts

| Script                         | Does                                                                      |
| ------------------------------ | ------------------------------------------------------------------------- |
| `pnpm dev`                     | Dev server                                                                |
| `pnpm build`                   | Production build (Vercel preset via Nitro)                                |
| `pnpm test`                    | Vitest unit + DB integration tests                                        |
| `pnpm test:e2e`                | Playwright smoke test of the core loop (local Supabase; installed Chrome) |
| `pnpm typecheck` / `pnpm lint` | Type check / ESLint                                                       |
| `pnpm db:migrate`              | `prisma migrate dev` (create + apply a migration)                         |
| `pnpm db:seed`                 | Seed invented data                                                        |
| `pnpm db:zips`                 | Load every US zip centroid (Census ZCTA Gazetteer). Safe to re-run        |
| `pnpm db:studio`               | Prisma Studio                                                             |

## How it fits together

- **All data access goes through server functions** in [src/functions/](src/functions). Each one checks auth with middleware from [src/server/middleware.ts](src/server/middleware.ts) (`requireUser`, `requireAdmin`). Route `beforeLoad` guards only gate the UI.
- **Supabase Data API is locked out** of app tables: RLS on with no policies, and grants revoked for `anon` / `authenticated` (see the first migration). The browser never talks to Supabase directly.
- **Auth:** `@supabase/ssr` cookie session, verified with `getClaims()` in [src/server/auth.ts](src/server/auth.ts). A `profiles` row is created on first sign-in. Disabling a user bans them in Supabase Auth too.
- **Prisma owns the `public` schema.** PostGIS lives in the `extensions` schema. `geography` columns are `Unsupported` in Prisma, so read and write them with raw SQL.
- **Server-only code** lives in `src/server/`. Do not import it from components. TanStack's import protection fails the build if a client bundle reaches it.

## Environments

| Env        | Supabase                                                      | App                                                                               |
| ---------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Local      | `supabase start`                                              | `pnpm dev`                                                                        |
| Staging    | project `donate-good-stuff-staging` (org "Donate Good Stuff") | Vercel project `donategoodstuff`: https://donategoodstuff.vercel.app and previews |
| Production | created on Jen's account at launch                            | Vercel production                                                                 |

Until launch, the Vercel project's Production slot serves staging. At launch, its Production env vars move to Jen's Supabase project.

Deploy by hand: `vercel deploy --prod` (Git deploys need the Vercel GitHub app on the `donategoodstuff` org). Migrate staging: `DATABASE_URL=<staging session pooler URL> pnpm exec prisma migrate deploy`.

Env vars: see [.env.example](.env.example). Hosted `DATABASE_URL` should be the Supavisor session pooler URL.

## Data and privacy

Real nonprofit data from the old Caspio database goes in `data/import/` (gitignored) and is never committed. Seed data is invented.

## License

MIT © 2026 Jack Sloan. See [LICENSE](LICENSE). `docs/previous/` is Hero Search (Donate Good Stuff) content and is not covered.
