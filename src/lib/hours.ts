// Drop-off hours. Stored per weekday as "HH:MM" local times.
// MVP: every org is in Minnesota, so one time zone. Add a per-org zone when
// the directory grows past Central time.
export const ORG_TIME_ZONE = 'America/Chicago'

export type DayHours = { dayOfWeek: number; opensAt: string; closesAt: string }

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
}

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Weekday (0 = Sunday) and minutes since midnight of `now` in `timeZone`. */
export function localDayAndMinutes(now: Date, timeZone = ORG_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return {
    day: WEEKDAY_INDEX[get('weekday')],
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  }
}

/** True when `now` falls inside one of the open windows. Close time is exclusive. */
export function isOpenNow(
  hours: Array<DayHours>,
  now: Date,
  timeZone = ORG_TIME_ZONE,
) {
  const { day, minutes } = localDayAndMinutes(now, timeZone)
  return hours.some(
    (h) =>
      h.dayOfWeek === day &&
      minutes >= toMinutes(h.opensAt) &&
      minutes < toMinutes(h.closesAt),
  )
}

/** "9:00 AM" from "09:00". */
export function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`
}
