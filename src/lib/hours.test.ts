import { describe, expect, it } from 'vitest'
import { formatTime, isOpenNow, localDayAndMinutes } from './hours'

const hours = [
  { dayOfWeek: 1, opensAt: '09:00', closesAt: '17:00' },
  { dayOfWeek: 6, opensAt: '10:00', closesAt: '14:00' },
]

describe('hours', () => {
  it('reads weekday and minutes in Central time', () => {
    // 2026-12-21 is a Monday. 15:30 UTC = 09:30 CST.
    expect(localDayAndMinutes(new Date('2026-12-21T15:30:00Z'))).toEqual({
      day: 1,
      minutes: 9 * 60 + 30,
    })
  })

  it('is open inside a window and closed at the close time', () => {
    expect(isOpenNow(hours, new Date('2026-12-21T15:30:00Z'))).toBe(true) // Mon 9:30
    expect(isOpenNow(hours, new Date('2026-12-21T14:59:00Z'))).toBe(false) // Mon 8:59
    expect(isOpenNow(hours, new Date('2026-12-21T23:00:00Z'))).toBe(false) // Mon 17:00
    expect(isOpenNow(hours, new Date('2026-12-22T15:30:00Z'))).toBe(false) // Tue
  })

  it('handles daylight saving time', () => {
    // 2026-07-04 is a Saturday. 16:00 UTC = 11:00 CDT.
    expect(isOpenNow(hours, new Date('2026-07-04T16:00:00Z'))).toBe(true)
  })

  it('formats times', () => {
    expect(formatTime('09:00')).toBe('9:00 AM')
    expect(formatTime('12:30')).toBe('12:30 PM')
    expect(formatTime('00:15')).toBe('12:15 AM')
    expect(formatTime('17:00')).toBe('5:00 PM')
  })
})
