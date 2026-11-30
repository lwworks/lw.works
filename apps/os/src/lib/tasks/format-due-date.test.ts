import { describe, expect, it } from 'vitest'
import { formatDueDate } from '@/lib/tasks/format-due-date'

describe('formatDueDate', () => {
  it('drops the year within the current year and keeps it otherwise', () => {
    expect(formatDueDate('2026-12-03', '2026-11-30')).toBe('3. Dez.')
    expect(formatDueDate('2027-01-15', '2026-11-30')).toBe('15. Jan. 2027')
  })
})
