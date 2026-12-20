import { ORG_TIME_ZONE } from './hours'

/** Offset of `timeZone` from UTC at `at`, in minutes (Central is -300 or -360). */
function offsetMinutes(at: Date, timeZone: string) {
  const name = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'longOffset',
  })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName')?.value // "GMT-05:00" or "GMT"
  const m = name?.match(/GMT([+-])(\d{2}):(\d{2})/)
  if (!m) return 0
  const sign = m[1] === '-' ? -1 : 1
  return sign * (Number(m[2]) * 60 + Number(m[3]))
}

/** The last second of a calendar day ("2027-01-31") in `timeZone`, as a UTC Date. */
export function endOfDay(isoDate: string, timeZone = ORG_TIME_ZONE) {
  const naiveUtc = new Date(`${isoDate}T23:59:59Z`)
  return new Date(
    naiveUtc.getTime() - offsetMinutes(naiveUtc, timeZone) * 60_000,
  )
}

/** "YYYY-MM-DD" of `at` in `timeZone`, for <input type="date">. */
export function toDateInput(at: Date | string, timeZone = ORG_TIME_ZONE) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(at))
}

/** Today as "YYYY-MM-DD" in `timeZone`. */
export function todayInput(timeZone = ORG_TIME_ZONE) {
  return toDateInput(new Date(), timeZone)
}
