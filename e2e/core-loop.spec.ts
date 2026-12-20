// Core loop smoke test (docs/mvp.md):
//   a nonprofit registers → an admin approves → the nonprofit posts a
//   listing → a donor finds it by ZIP.
// Runs against LOCAL Supabase only. Creates its own users and org and
// deletes the org afterwards.
import { existsSync } from 'node:fs'
import { PrismaPg } from '@prisma/adapter-pg'
import { expect, test } from '@playwright/test'
import { PrismaClient } from '../src/generated/prisma/client.ts'
import { E2E_ADMIN_EMAIL } from '../playwright.config.ts'
import type { Page } from '@playwright/test'

if (existsSync('.env')) process.loadEnvFile('.env')
const { SUPABASE_URL, SUPABASE_SECRET_KEY, DATABASE_URL } = process.env
const isLocal =
  !!SUPABASE_URL &&
  !!DATABASE_URL &&
  /\/\/(127\.0\.0\.1|localhost):/.test(SUPABASE_URL) &&
  /@(127\.0\.0\.1|localhost):/.test(DATABASE_URL)

const PASSWORD = 'local-e2e-password'
const RUN = Date.now().toString(36)
const NONPROFIT_EMAIL = `e2e-nonprofit-${RUN}@example.com`
const ORG_NAME = `E2E Pantry ${RUN}`
const ITEM = `Snowshoes ${RUN}`
const ZIP = '55104'

test.skip(!isLocal, 'needs local Supabase (supabase start + pnpm env:local)')

/** Create a confirmed auth user through the local Supabase admin API. */
async function ensureUser(email: string, firstName: string) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_SECRET_KEY!,
      Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { first_name: firstName },
    }),
  })
  // 422 = already exists (the admin is reused across runs).
  if (!res.ok && res.status !== 422) {
    throw new Error(
      `Could not create ${email}: ${res.status} ${await res.text()}`,
    )
  }
}

/** Navigate and wait until React has hydrated, so forms are interactive. */
async function open(page: Page, path: string) {
  await page.goto(path)
  await page.locator('html[data-hydrated="true"]').waitFor()
}

async function signIn(page: Page, email: string, redirect: string) {
  await open(page, `/login?redirect=${encodeURIComponent(redirect)}`)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL((url) => url.pathname === redirect)
  await page.locator('html[data-hydrated="true"]').waitFor()
}

async function signOut(page: Page) {
  await page.context().clearCookies()
}

test.beforeAll(async () => {
  await ensureUser(E2E_ADMIN_EMAIL, 'E2E Admin')
  await ensureUser(NONPROFIT_EMAIL, 'E2E Nonprofit')
})

test.afterAll(async () => {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: DATABASE_URL! }),
  })
  await prisma.organization.deleteMany({ where: { name: ORG_NAME } })
  await prisma.$disconnect()
})

test('register → approve → list → find', async ({ page }) => {
  // 1. Nonprofit registers an organization.
  await signIn(page, NONPROFIT_EMAIL, '/register-organization')
  await page.getByLabel('Name of organization').fill(ORG_NAME)
  await page.getByLabel('Nonprofit tax ID (EIN)').fill('41-0000000')
  await page
    .getByLabel('Mission (one sentence)')
    .fill('End-to-end test pantry.')
  await page.getByLabel('Email').fill('pantry@example.com')
  await page.getByLabel('Phone').fill('651-555-0100')
  await page.getByLabel('Street address').fill('1 Test Ave')
  await page.getByLabel('City').fill('Saint Paul')
  await page.getByLabel('ZIP code').fill(ZIP)
  await page.getByRole('button', { name: 'Register organization' }).click()
  await page.waitForURL(/\/my-organizations/)
  await expect(page.getByText(ORG_NAME)).toBeVisible()
  await expect(page.getByText('Waiting for review').first()).toBeVisible()

  // 2. It does not show in search yet.
  await open(
    page,
    `/search?zip=${ZIP}&mi=5&org=${encodeURIComponent(ORG_NAME)}`,
  )
  await expect(page.getByText(/0 organizations within 5 miles/)).toBeVisible()

  // 3. Admin approves it.
  await signOut(page)
  await signIn(page, E2E_ADMIN_EMAIL, '/admin/organizations')
  const card = page.locator('[data-slot=card]', { hasText: ORG_NAME })
  await card.getByRole('button', { name: 'Approve' }).click()
  await expect(card).toHaveCount(0)

  // 4. Nonprofit posts a listing.
  await signOut(page)
  await signIn(page, NONPROFIT_EMAIL, '/my-organizations')
  await page
    .getByRole('link', { name: 'Manage listings and profile' })
    .first()
    .click()
  await page.getByLabel('Item needed').fill(ITEM)
  await page.getByLabel('Sports and Recreation').check()
  await page.getByRole('button', { name: 'Add listing' }).click()
  await expect(
    page.getByRole('heading', { name: /Current needs\s*\(1\)/ }),
  ).toBeVisible()

  // 5. A donor (signed out) finds it by ZIP and item.
  await signOut(page)
  await open(page, `/search?zip=${ZIP}&mi=5&q=${encodeURIComponent(ITEM)}`)
  const result = page.locator('[data-slot=card]', { hasText: ORG_NAME })
  await expect(result).toBeVisible()
  await expect(result).toContainText(ITEM)
  await result.getByRole('link', { name: ORG_NAME }).click()
  await expect(page.getByRole('heading', { name: ORG_NAME })).toBeVisible()
  await expect(page.getByText(ITEM)).toBeVisible()
})

test('a sign-in before hydration never puts the password in the URL', async ({
  page,
}) => {
  await page.route('**/*.js', (route) => route.abort()) // keep React from loading
  await page.goto('/login')
  await page.getByLabel('Email').fill('nobody@example.com')
  await page.getByLabel('Password').fill('not-a-real-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForLoadState()
  expect(page.url()).not.toContain('password')
  expect(page.url()).not.toContain('nobody')
})

test('old URLs redirect', async ({ request }) => {
  const res = await request.get('/donate-stuff.html', { maxRedirects: 0 })
  expect(res.status()).toBe(301)
  expect(res.headers()['location']).toBe('/search')
})
