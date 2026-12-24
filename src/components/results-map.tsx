import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import 'leaflet/dist/leaflet.css'
import type Leaflet from 'leaflet'
import type { Map as LeafletMap, Marker } from 'leaflet'
import { cn } from '#/lib/utils'

export type MapPin = {
  id: string
  slug: string
  name: string
  lat: number
  lng: number
  /** The number on the pin, matching the result card. */
  n: number
}

// Preview tiles: OpenStreetMap's own servers, which are for light use only.
// Pick a tile provider before launch; see docs/brand.md, "Map".
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

/**
 * Search results on a map: numbered pins that match the numbered cards, and an
 * amber dot where the search is measured from. Leaflet loads only in the browser.
 */
export function ResultsMap({
  origin,
  pins,
  activeId,
  className,
}: {
  origin: { lat: number; lng: number }
  pins: Array<MapPin>
  activeId?: string | null
  className?: string
}) {
  const el = useRef<HTMLDivElement>(null)
  const markers = useRef(new Map<string, Marker>())
  const [lib, setLib] = useState<{ L: typeof Leaflet; map: LeafletMap } | null>(
    null,
  )
  const navigate = useNavigate()
  const key = pins.map((p) => p.id).join(',')

  // Make the map once. A new search only swaps the pins, so the tiles never flash.
  useEffect(() => {
    let map: LeafletMap | undefined
    let cancelled = false
    void import('leaflet').then(({ default: L }) => {
      if (cancelled || !el.current) return
      map = L.map(el.current, { scrollWheelZoom: false })
      L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map)
      setLib({ L, map })
    })
    return () => {
      cancelled = true
      map?.remove()
    }
  }, [])

  useEffect(() => {
    if (!lib) return
    const { L, map } = lib
    const layer = L.layerGroup().addTo(map)
    L.marker([origin.lat, origin.lng], {
      icon: L.divIcon({
        className: 'map-origin',
        html: '<span></span>',
        iconSize: [18, 18],
      }),
      interactive: false,
      keyboard: false,
    }).addTo(layer)
    const bounds = L.latLngBounds([[origin.lat, origin.lng]])
    markers.current.clear()
    for (const p of pins) {
      const m = L.marker([p.lat, p.lng], {
        icon: L.divIcon({
          className: 'map-pin',
          html: `<span>${p.n}</span>`,
          iconSize: [30, 30],
        }),
        title: p.name,
        alt: `${p.n}. ${p.name}`,
        riseOnHover: true,
      }).addTo(layer)
      m.on('click', () =>
        navigate({ to: '/orgs/$slug', params: { slug: p.slug } }),
      )
      markers.current.set(p.id, m)
      bounds.extend([p.lat, p.lng])
    }
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13, animate: false })
    return () => {
      layer.remove()
    }
    // Rebuild the pins only when the search moves or the results change.
  }, [lib, origin.lat, origin.lng, key])

  useEffect(() => {
    for (const [id, m] of markers.current) {
      m.getElement()?.classList.toggle('is-active', id === activeId)
      m.setZIndexOffset(id === activeId ? 1000 : 0)
    }
  }, [activeId])

  return (
    <div
      ref={el}
      role="region"
      aria-label="Map of the results"
      className={cn(
        'isolate overflow-hidden rounded-[calc(var(--radius)*1.5)] border bg-muted',
        className,
      )}
    />
  )
}
