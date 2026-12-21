import { describe, expect, it } from 'vitest'
import { parseGazetteer } from './zcta'

const HEADER =
  'GEOID|GEOIDFQ|ALAND|AWATER|ALAND_SQMI|AWATER_SQMI|INTPTLAT|INTPTLONG'
const row = (zip: string, lat: string, lng: string) =>
  `${zip}|860Z200US${zip}|1|1|1|1|${lat}|${lng}`

describe('parseGazetteer', () => {
  it('reads ZIP, latitude and longitude by column name', () => {
    const text = [
      HEADER,
      row('55104', '44.953894', '-93.164446'),
      row('00601', '18.180621', '-66.749931'),
      '',
    ].join('\n')
    expect(parseGazetteer(text)).toEqual([
      { zip: '55104', lat: 44.953894, lng: -93.164446 },
      { zip: '00601', lat: 18.180621, lng: -66.749931 },
    ])
  })

  it('keeps leading zeros and handles CRLF and padded cells', () => {
    const text = `${HEADER}\r\n 02134 |x|1|1|1|1| 42.35 | -71.13 \r\n`
    expect(parseGazetteer(text)).toEqual([
      { zip: '02134', lat: 42.35, lng: -71.13 },
    ])
  })

  it('works when columns are in another order', () => {
    const text = 'INTPTLONG|GEOID|INTPTLAT\n-93.1|55104|44.9'
    expect(parseGazetteer(text)).toEqual([
      { zip: '55104', lat: 44.9, lng: -93.1 },
    ])
  })

  it('rejects a file with no rows or a missing column', () => {
    expect(() => parseGazetteer(HEADER)).toThrow('no rows')
    expect(() => parseGazetteer('GEOID|INTPTLAT\n55104|44.9')).toThrow(
      'no INTPTLONG column',
    )
  })

  it('rejects bad ZIPs, duplicates and bad coordinates', () => {
    const bad = (r: string) => () => parseGazetteer(`${HEADER}\n${r}`)
    expect(bad(row('5510', '44', '-93'))).toThrow('bad ZIP')
    expect(bad(row('55104', 'x', '-93'))).toThrow('bad latitude')
    expect(bad(row('55104', '44', '-200'))).toThrow('bad longitude')
    expect(() =>
      parseGazetteer(
        `${HEADER}\n${row('55104', '44', '-93')}\n${row('55104', '44', '-93')}`,
      ),
    ).toThrow('twice')
  })
})
