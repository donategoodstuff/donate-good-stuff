import { Link, createFileRoute } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { FormError, errorMessage } from '#/components/auth-card'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { submitNomination } from '#/functions/nominations'
import { nominationInputSchema } from '#/lib/nomination-schema'
import { US_STATES } from '#/lib/org-schema'
import type { NominationInput } from '#/lib/nomination-schema'

export const Route = createFileRoute('/nominate')({
  head: () => ({
    meta: [{ title: 'Nominate an organization · Donate Good Stuff' }],
  }),
  component: NominatePage,
})

const selectClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

function NominatePage() {
  const submit = useServerFn(submitNomination)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const f = new FormData(e.currentTarget)
    const s = (k: string) => String(f.get(k) ?? '')
    const input: NominationInput = {
      orgName: s('orgName'),
      website: s('website'),
      address: s('address'),
      city: s('city'),
      state: s('state'),
      zip: s('zip'),
      nominatorFirstName: s('nominatorFirstName'),
      nominatorLastName: s('nominatorLastName'),
      nominatorEmail: s('nominatorEmail'),
      nominatorPhone: s('nominatorPhone'),
      company: s('company'),
    }
    const parsed = nominationInputSchema.safeParse(input)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the form.')
      return
    }
    setPending(true)
    try {
      await submit({ data: input })
      setDone(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  if (done) {
    return (
      <div className="grid max-w-prose gap-4">
        <h1 className="text-2xl font-semibold">Thank you!</h1>
        <Alert>
          <AlertDescription>
            We got your nomination. Our volunteers will reach out to the
            organization and invite them to list what they need.
          </AlertDescription>
        </Alert>
        <Link to="/search" className="text-sm underline">
          Back to search
        </Link>
      </div>
    )
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">Nominate an organization</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Know a nonprofit that should be listed? Tell us and we'll invite them.
          There are places where we don't have organizations listed yet, so this
          helps a lot.
        </p>
      </div>
      <form method="post" onSubmit={onSubmit} className="grid gap-6" noValidate>
        <FormError message={error} />
        {/* Honeypot: hidden from people; bots fill it in. */}
        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">The organization</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Organization name" name="orgName" required />
            <Field label="Website" name="website" placeholder="example.org" />
            <div className="md:col-span-2">
              <Field label="Street address" name="address" />
            </div>
            <Field label="City" name="city" />
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="state">State</Label>
                <select
                  id="state"
                  name="state"
                  className={selectClass}
                  defaultValue="MN"
                >
                  <option value="">—</option>
                  {US_STATES.map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                label="ZIP code"
                name="zip"
                inputMode="numeric"
                maxLength={5}
              />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">You</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field
              label="First name"
              name="nominatorFirstName"
              autoComplete="given-name"
            />
            <Field
              label="Last name"
              name="nominatorLastName"
              autoComplete="family-name"
            />
            <Field
              label="Email"
              name="nominatorEmail"
              type="email"
              autoComplete="email"
              required
            />
            <Field label="Phone (optional)" name="nominatorPhone" type="tel" />
            <p className="text-xs text-muted-foreground md:col-span-2">
              We only use your contact details if we have a question about the
              nomination.
            </p>
          </CardContent>
        </Card>
        <Button type="submit" disabled={pending} className="justify-self-start">
          {pending ? 'Sending…' : 'Send nomination'}
        </Button>
      </form>
    </div>
  )
}

function Field(
  props: { label: string; name: string } & React.ComponentProps<typeof Input>,
) {
  const { label, name, ...rest } = props
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} {...rest} />
    </div>
  )
}
