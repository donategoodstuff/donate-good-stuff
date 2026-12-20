import { createFileRoute, getRouteApi, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '#/components/auth-card'
import { ListingForm } from '#/components/listing-form'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import type {
  getManagedOrg} from '#/functions/manage';
import {
  createOrgListing,
  deleteOrgListing,
  endOrgListing,
  updateOrgListing,
} from '#/functions/manage'
import { listCategories } from '#/functions/search'
import { toDateInput } from '#/lib/dates'
import { isListingActive } from '#/lib/listing-schema'

export const Route = createFileRoute('/_authed/manage/$slug/')({
  loader: () => listCategories(),
  component: ManageListingsPage,
})

const layout = getRouteApi('/_authed/manage/$slug')
type Listing = Awaited<ReturnType<typeof getManagedOrg>>['listings'][number]

function ManageListingsPage() {
  const org = layout.useLoaderData()
  const categories = Route.useLoaderData()
  const router = useRouter()
  const create = useServerFn(createOrgListing)
  const [adding, setAdding] = useState(org.listings.length === 0)

  const active = org.listings.filter((l) => isListingActive(l.expiresAt))
  const ended = org.listings.filter((l) => !isListingActive(l.expiresAt))

  return (
    <div className="grid gap-6">
      {adding ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add a need</CardTitle>
          </CardHeader>
          <CardContent>
            <ListingForm
              categories={categories}
              submitLabel="Add listing"
              onCancel={
                org.listings.length ? () => setAdding(false) : undefined
              }
              onSubmit={async (listing) => {
                const r = await create({ data: { slug: org.slug, listing } })
                if (!r.ok) return r.error
                toast.success('Listing added')
                setAdding(false)
                await router.invalidate()
              }}
            />
          </CardContent>
        </Card>
      ) : (
        <Button className="justify-self-start" onClick={() => setAdding(true)}>
          Add a need
        </Button>
      )}

      <section className="grid gap-3">
        <h2 className="text-lg font-medium">Current needs ({active.length})</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">No current listings.</p>
        ) : (
          active.map((l) => (
            <ListingRow key={l.id} listing={l} categories={categories} />
          ))
        )}
      </section>

      {ended.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-lg font-medium">Ended ({ended.length})</h2>
          <p className="-mt-2 text-sm text-muted-foreground">
            Not shown to donors. Edit one and set a new date, or leave the date
            empty, to post it again.
          </p>
          {ended.map((l) => (
            <ListingRow key={l.id} listing={l} categories={categories} ended />
          ))}
        </section>
      )}
    </div>
  )
}

function ListingRow({
  listing,
  categories,
  ended = false,
}: {
  listing: Listing
  categories: Array<{ slug: string; name: string }>
  ended?: boolean
}) {
  const router = useRouter()
  const update = useServerFn(updateOrgListing)
  const end = useServerFn(endOrgListing)
  const remove = useServerFn(deleteOrgListing)
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function run(
    fn: () => Promise<{ ok: boolean; error?: string }>,
    done: string,
  ) {
    try {
      const r = await fn()
      if (!r.ok) return toast.error(r.error ?? 'Failed')
      toast.success(done)
      await router.invalidate()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  if (editing) {
    return (
      <Card className="py-4">
        <CardContent>
          <ListingForm
            categories={categories}
            submitLabel="Save"
            initial={{
              title: listing.title,
              description: listing.description,
              quantity: listing.quantity,
              // An ended listing starts with an empty date, ready to repost.
              expiresOn:
                listing.expiresAt && !ended
                  ? toDateInput(listing.expiresAt)
                  : '',
              categorySlugs: listing.categories.map((c) => c.slug),
            }}
            onCancel={() => setEditing(false)}
            onSubmit={async (input) => {
              const r = await update({
                data: { listingId: listing.id, listing: input },
              })
              if (!r.ok) return r.error
              toast.success('Listing saved')
              setEditing(false)
              await router.invalidate()
            }}
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={`py-4 ${ended ? 'opacity-70' : ''}`}>
      <CardContent className="grid gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-medium">
            {listing.title}
            {listing.quantity ? ` (${listing.quantity})` : ''}
          </span>
          <span className="text-xs text-muted-foreground">
            {listing.expiresAt
              ? `${ended ? 'Ended' : 'Needed until'} ${new Date(listing.expiresAt).toLocaleDateString()}`
              : 'Ongoing need'}
          </span>
        </div>
        {listing.description && (
          <p className="text-sm">{listing.description}</p>
        )}
        <div className="flex flex-wrap gap-1">
          {listing.categories.map((c) => (
            <Badge key={c.slug} variant="outline" className="text-xs">
              {c.name}
            </Badge>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            {ended ? 'Edit and repost' : 'Edit'}
          </Button>
          {!ended && (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                run(
                  () => end({ data: { listingId: listing.id } }),
                  'Marked as no longer needed',
                )
              }
            >
              No longer needed
            </Button>
          )}
          {confirmDelete ? (
            <>
              <Button
                size="sm"
                variant="destructive"
                onClick={() =>
                  run(
                    () => remove({ data: { listingId: listing.id } }),
                    'Listing deleted',
                  )
                }
              >
                Delete for good
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setConfirmDelete(false)}
              >
                Keep
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
