// US ZIP code centroids from the Census ZCTA Gazetteer (public domain).
// ZCTAs cover residential ZIPs. PO-box-only and single-business ZIPs have no
// ZCTA, so search cannot use them as a starting point.

export const ZCTA_YEAR = 2026
export const ZCTA_URL = `https://www2.census.gov/geo/docs/maps-data/data/gazetteer/${ZCTA_YEAR}_Gazetteer/${ZCTA_YEAR}_Gaz_zcta_national.zip`
/** SHA-256 of the zip file above, checked before import. */
export const ZCTA_SHA256 =
  'f1e9046b91f6e60686a99343cb2752834c02b0764939403b331c78c017e2c54c'

export type ZipCentroid = { zip: string; lat: number; lng: number }

/**
 * Parses the Gazetteer text file: pipe-delimited, one header row.
 * Finds columns by name, so a reordered file still works.
 * Throws on any bad row: a partial import is worse than none.
 */
export function parseGazetteer(text: string): ZipCentroid[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '')
  if (lines.length < 2) throw new Error('Gazetteer file has no rows')

  const header = lines[0].split('|').map((h) => h.trim())
  const col = (name: string) => {
    const i = header.indexOf(name)
    if (i === -1) throw new Error(`Gazetteer file has no ${name} column`)
    return i
  }
  const zipCol = col('GEOID')
  const latCol = col('INTPTLAT')
  const lngCol = col('INTPTLONG')

  const seen = new Set<string>()
  return lines.slice(1).map((line, i) => {
    const cells = line.split('|').map((c) => c.trim())
    const zip = cells[zipCol]
    const lat = Number(cells[latCol])
    const lng = Number(cells[lngCol])
    const row = i + 2
    if (!/^\d{5}$/.test(zip)) throw new Error(`Row ${row}: bad ZIP "${zip}"`)
    if (seen.has(zip)) throw new Error(`Row ${row}: ZIP ${zip} twice`)
    if (!Number.isFinite(lat) || lat < -90 || lat > 90)
      throw new Error(`Row ${row}: bad latitude for ${zip}`)
    if (!Number.isFinite(lng) || lng < -180 || lng > 180)
      throw new Error(`Row ${row}: bad longitude for ${zip}`)
    seen.add(zip)
    return { zip, lat, lng }
  })
}
