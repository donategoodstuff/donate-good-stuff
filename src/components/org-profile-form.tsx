import { useState } from 'react'
import { FormError, errorMessage } from '#/components/auth-card'
import { CheckboxField, StateSelect } from '#/components/form-controls'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import { DAY_NAMES } from '#/lib/hours'
import { organizationInputSchema } from '#/lib/org-schema'
import type { DayHours } from '#/lib/hours'
import type { OrganizationInput } from '#/lib/org-schema'

// Monday first, Sunday last.
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

type DayRow = { open: boolean; opensAt: string; closesAt: string }

export type OrgProfileInitial = Omit<OrganizationInput, 'hours'> & {
  hours: Array<DayHours>
}

/**
 * The organization profile form, shared by registration and editing.
 * Validates on the client first; `onSubmit` gets the raw input and may
 * return an error message or throw.
 */
export function OrgProfileForm({
  causes,
  initial,
  submitLabel,
  pendingLabel,
  onSubmit: save,
}: {
  causes: Array<{ slug: string; name: string }>
  initial?: OrgProfileInitial
  submitLabel: string
  pendingLabel: string
  onSubmit: (input: OrganizationInput) => Promise<string | void>
}) {
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [days, setDays] = useState<Record<number, DayRow>>(() => {
    const byDay = new Map(initial?.hours.map((h) => [h.dayOfWeek, h]))
    return Object.fromEntries(
      DAY_ORDER.map((d) => {
        const h = byDay.get(d)
        if (initial) {
          return [
            d,
            {
              open: !!h,
              opensAt: h?.opensAt ?? '09:00',
              closesAt: h?.closesAt ?? '17:00',
            },
          ]
        }
        return [
          d,
          { open: d >= 1 && d <= 5, opensAt: '09:00', closesAt: '17:00' },
        ]
      }),
    )
  })

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    const f = new FormData(e.currentTarget)
    const s = (k: string) => String(f.get(k) ?? '')
    const input: OrganizationInput = {
      name: s('name'),
      ein: s('ein'),
      mission: s('mission'),
      website: s('website'),
      email: s('email'),
      phone: s('phone'),
      address: s('address'),
      city: s('city'),
      state: s('state'),
      zip: s('zip'),
      byAppointment: f.get('byAppointment') === 'on',
      mailIn: f.get('mailIn') === 'on',
      pickup: f.get('pickup') === 'on',
      causeSlugs: f.getAll('causes').map(String),
      hours: DAY_ORDER.filter((d) => days[d].open).map((d) => ({
        dayOfWeek: d,
        opensAt: days[d].opensAt,
        closesAt: days[d].closesAt,
      })),
    }

    // Validate here first so people see field messages without a round trip.
    const parsed = organizationInputSchema.safeParse(input)
    if (!parsed.success) {
      const errs: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form')
        errs[key] ??= issue.message
      }
      setFieldErrors(errs)
      setError('Please fix the highlighted fields.')
      return
    }

    setPending(true)
    try {
      const message = await save(input)
      if (message) setError(message)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  const fe = (k: string) =>
    fieldErrors[k] ? (
      <p className="text-xs text-destructive">{fieldErrors[k]}</p>
    ) : null

  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-6" noValidate>
      <FormError message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Organization</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field
            label="Name of organization"
            name="name"
            defaultValue={initial?.name}
            required
            error={fe('name')}
          />
          <Field
            label="Nonprofit tax ID (EIN)"
            name="ein"
            placeholder="12-3456789"
            defaultValue={initial?.ein}
            required
            error={fe('ein')}
          />
          <div className="grid gap-2 md:col-span-2">
            <Label htmlFor="mission">Mission (one sentence)</Label>
            <Textarea
              id="mission"
              name="mission"
              rows={2}
              required
              defaultValue={initial?.mission}
            />
            {fe('mission')}
          </div>
          <Field
            label="Website"
            name="website"
            placeholder="example.org"
            defaultValue={initial?.website}
            error={fe('website')}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contact and address</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field
            label="Email"
            name="email"
            type="email"
            defaultValue={initial?.email}
            required
            error={fe('email')}
          />
          <Field
            label="Phone"
            name="phone"
            type="tel"
            defaultValue={initial?.phone}
            required
            error={fe('phone')}
          />
          <div className="md:col-span-2">
            <Field
              label="Street address"
              name="address"
              defaultValue={initial?.address}
              required
              error={fe('address')}
            />
          </div>
          <Field
            label="City"
            name="city"
            defaultValue={initial?.city}
            required
            error={fe('city')}
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="state">State</Label>
              <StateSelect
                id="state"
                name="state"
                defaultValue={initial?.state ?? 'MN'}
              />
              {fe('state')}
            </div>
            <Field
              label="ZIP code"
              name="zip"
              defaultValue={initial?.zip}
              inputMode="numeric"
              maxLength={5}
              required
              error={fe('zip')}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Donation drop-off</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex flex-wrap gap-6">
            <CheckboxField
              name="byAppointment"
              label="Drop-off by appointment"
              defaultChecked={initial?.byAppointment}
            />
            <CheckboxField
              name="mailIn"
              label="Mail-in donations accepted"
              defaultChecked={initial?.mailIn}
            />
            <CheckboxField
              name="pickup"
              label="We can pick up donations"
              defaultChecked={initial?.pickup}
            />
          </div>
          <div className="grid gap-2">
            <span className="text-sm font-medium">Drop-off hours</span>
            <div className="grid gap-2">
              {DAY_ORDER.map((d) => (
                <div
                  key={d}
                  className="flex flex-wrap items-center gap-3 text-sm"
                >
                  <CheckboxField
                    className="w-32"
                    label={DAY_NAMES[d]}
                    checked={days[d].open}
                    onCheckedChange={(checked) =>
                      setDays((prev) => ({
                        ...prev,
                        [d]: { ...prev[d], open: checked === true },
                      }))
                    }
                  />
                  {days[d].open ? (
                    <>
                      <Input
                        type="time"
                        aria-label={`${DAY_NAMES[d]} opens`}
                        className="w-32"
                        value={days[d].opensAt}
                        onChange={(e) =>
                          setDays((prev) => ({
                            ...prev,
                            [d]: { ...prev[d], opensAt: e.target.value },
                          }))
                        }
                      />
                      <span>to</span>
                      <Input
                        type="time"
                        aria-label={`${DAY_NAMES[d]} closes`}
                        className="w-32"
                        value={days[d].closesAt}
                        onChange={(e) =>
                          setDays((prev) => ({
                            ...prev,
                            [d]: { ...prev[d], closesAt: e.target.value },
                          }))
                        }
                      />
                    </>
                  ) : (
                    <span className="text-muted-foreground">Closed</span>
                  )}
                </div>
              ))}
            </div>
            {fe('hours')}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cause areas</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {causes.map((c) => (
            <CheckboxField
              key={c.slug}
              name="causes"
              value={c.slug}
              label={c.name}
              defaultChecked={initial?.causeSlugs.includes(c.slug)}
            />
          ))}
        </CardContent>
      </Card>

      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? pendingLabel : submitLabel}
      </Button>
    </form>
  )
}

function Field(
  props: {
    label: string
    name: string
    error?: React.ReactNode
  } & React.ComponentProps<typeof Input>,
) {
  const { label, name, error, ...rest } = props
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      {error}
    </div>
  )
}
