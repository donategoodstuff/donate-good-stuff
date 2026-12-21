import { Link, createFileRoute } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import {
  FormActions,
  FormError,
  FormSection,
  NO_STATE,
  StateField,
  SubmitButton,
  TextField,
} from '#/components/form-controls'
import { PageHeader } from '#/components/page'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { FieldDescription } from '#/components/ui/field'
import { submitNomination } from '#/functions/nominations'
import { useFormSubmit } from '#/hooks/use-form-submit'
import { nominationInputSchema } from '#/lib/nomination-schema'
import type { NominationInput } from '#/lib/nomination-schema'

export const Route = createFileRoute('/nominate')({
  head: () => ({
    meta: [{ title: 'Nominate an organization · Donate Good Stuff' }],
  }),
  component: NominatePage,
})

function NominatePage() {
  const submitFn = useServerFn(submitNomination)
  const [done, setDone] = useState(false)
  const { error, fieldErrors: fe, pending, submit } = useFormSubmit()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const s = (k: string) => String(f.get(k) ?? '')
    const input: NominationInput = {
      orgName: s('orgName'),
      website: s('website'),
      address: s('address'),
      city: s('city'),
      state: s('state') === NO_STATE ? '' : s('state'),
      zip: s('zip'),
      nominatorFirstName: s('nominatorFirstName'),
      nominatorLastName: s('nominatorLastName'),
      nominatorEmail: s('nominatorEmail'),
      nominatorPhone: s('nominatorPhone'),
      company: s('company'),
    }
    void submit(
      async () => {
        await submitFn({ data: input })
        setDone(true)
      },
      { schema: nominationInputSchema, input },
    )
  }

  if (done) {
    return (
      <div className="grid max-w-prose gap-4">
        <PageHeader title="Thank you!" />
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
      <PageHeader
        title="Nominate an organization"
        description="Know a nonprofit that should be listed? Tell us and we'll invite them. There are places where we don't have organizations listed yet, so this helps a lot."
      />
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
        <FormSection title="The organization">
          <TextField
            label="Organization name"
            name="orgName"
            required
            error={fe.orgName}
          />
          <TextField
            label="Website"
            name="website"
            placeholder="example.org"
            optional
            error={fe.website}
          />
          <TextField
            label="Street address"
            name="address"
            optional
            error={fe.address}
            className="md:col-span-2"
          />
          <TextField label="City" name="city" optional error={fe.city} />
          <div className="grid grid-cols-2 gap-3">
            <StateField defaultValue="MN" optional error={fe.state} />
            <TextField
              label="ZIP code"
              name="zip"
              inputMode="numeric"
              maxLength={5}
              optional
              error={fe.zip}
            />
          </div>
        </FormSection>
        <FormSection title="You">
          <TextField
            label="First name"
            name="nominatorFirstName"
            autoComplete="given-name"
            optional
            error={fe.nominatorFirstName}
          />
          <TextField
            label="Last name"
            name="nominatorLastName"
            autoComplete="family-name"
            optional
            error={fe.nominatorLastName}
          />
          <TextField
            label="Email"
            name="nominatorEmail"
            type="email"
            autoComplete="email"
            required
            error={fe.nominatorEmail}
          />
          <TextField
            label="Phone"
            name="nominatorPhone"
            type="tel"
            optional
            error={fe.nominatorPhone}
          />
          <FieldDescription className="md:col-span-2">
            We only use your contact details if we have a question about the
            nomination.
          </FieldDescription>
        </FormSection>
        <FormActions>
          <SubmitButton pending={pending} pendingLabel="Sending…">
            Send nomination
          </SubmitButton>
        </FormActions>
      </form>
    </div>
  )
}
