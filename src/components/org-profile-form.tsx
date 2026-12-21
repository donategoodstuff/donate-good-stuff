import { useState } from 'react'
import {
  CheckboxField,
  CheckboxGroup,
  FormActions,
  FormError,
  FormSection,
  StateField,
  SubmitButton,
  TextField,
  TextareaField,
} from '#/components/form-controls'
import { Input } from '#/components/ui/input'
import { useFormSubmit } from '#/hooks/use-form-submit'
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
  const { error, fieldErrors: fe, pending, submit } = useFormSubmit()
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

  function setDay(d: number, patch: Partial<DayRow>) {
    setDays((prev) => ({ ...prev, [d]: { ...prev[d], ...patch } }))
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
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
    // Validated here first so people see field messages without a round trip.
    void submit(() => save(input), { schema: organizationInputSchema, input })
  }

  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-6" noValidate>
      <FormError message={error} />

      <FormSection title="Organization">
        <TextField
          label="Name of organization"
          name="name"
          defaultValue={initial?.name}
          required
          error={fe.name}
        />
        <TextField
          label="Nonprofit tax ID (EIN)"
          name="ein"
          placeholder="12-3456789"
          defaultValue={initial?.ein}
          required
          error={fe.ein}
        />
        <TextareaField
          label="Mission (one sentence)"
          name="mission"
          rows={2}
          required
          defaultValue={initial?.mission}
          error={fe.mission}
          className="md:col-span-2"
        />
        <TextField
          label="Website"
          name="website"
          placeholder="example.org"
          defaultValue={initial?.website}
          optional
          error={fe.website}
        />
      </FormSection>

      <FormSection title="Contact and address">
        <TextField
          label="Email"
          name="email"
          type="email"
          defaultValue={initial?.email}
          required
          error={fe.email}
        />
        <TextField
          label="Phone"
          name="phone"
          type="tel"
          defaultValue={initial?.phone}
          required
          error={fe.phone}
        />
        <TextField
          label="Street address"
          name="address"
          defaultValue={initial?.address}
          required
          error={fe.address}
          className="md:col-span-2"
        />
        <TextField
          label="City"
          name="city"
          defaultValue={initial?.city}
          required
          error={fe.city}
        />
        <div className="grid grid-cols-2 gap-3">
          <StateField defaultValue={initial?.state ?? 'MN'} error={fe.state} />
          <TextField
            label="ZIP code"
            name="zip"
            defaultValue={initial?.zip}
            inputMode="numeric"
            maxLength={5}
            required
            error={fe.zip}
          />
        </div>
      </FormSection>

      <FormSection title="Donation drop-off" columns={1}>
        <CheckboxGroup legend="Donation drop-off" legendHidden>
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
        </CheckboxGroup>
        <CheckboxGroup legend="Drop-off hours" layout="stack" error={fe.hours}>
          {DAY_ORDER.map((d) => (
            <div key={d} className="flex flex-wrap items-center gap-3">
              <CheckboxField
                className="w-32"
                label={DAY_NAMES[d]}
                checked={days[d].open}
                onCheckedChange={(checked) =>
                  setDay(d, { open: checked === true })
                }
              />
              {days[d].open ? (
                <>
                  <Input
                    type="time"
                    aria-label={`${DAY_NAMES[d]} opens`}
                    className="w-32"
                    value={days[d].opensAt}
                    onChange={(e) => setDay(d, { opensAt: e.target.value })}
                  />
                  <span className="text-sm">to</span>
                  <Input
                    type="time"
                    aria-label={`${DAY_NAMES[d]} closes`}
                    className="w-32"
                    value={days[d].closesAt}
                    onChange={(e) => setDay(d, { closesAt: e.target.value })}
                  />
                </>
              ) : (
                <span className="text-sm text-muted-foreground">Closed</span>
              )}
            </div>
          ))}
        </CheckboxGroup>
      </FormSection>

      <FormSection title="Cause areas" columns={1}>
        <CheckboxGroup legend="Cause areas" legendHidden error={fe.causeSlugs}>
          {causes.map((c) => (
            <CheckboxField
              key={c.slug}
              name="causes"
              value={c.slug}
              label={c.name}
              defaultChecked={initial?.causeSlugs.includes(c.slug)}
            />
          ))}
        </CheckboxGroup>
      </FormSection>

      <FormActions>
        <SubmitButton pending={pending} pendingLabel={pendingLabel}>
          {submitLabel}
        </SubmitButton>
      </FormActions>
    </form>
  )
}
