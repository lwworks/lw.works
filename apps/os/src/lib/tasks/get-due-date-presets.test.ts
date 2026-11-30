import { describe, expect, it } from 'vitest'
import { getDueDatePresets } from '@/lib/tasks/get-due-date-presets'

describe('getDueDatePresets', () => {
  it('picks tomorrow, the next Monday and the first of next month', () => {
    // 2026-11-30 is a Monday
    expect(getDueDatePresets('2026-11-30').map((preset) => preset.value)).toEqual(['2026-12-01', '2026-12-07', '2026-12-01'])
    // 2026-12-31 is a Thursday
    expect(getDueDatePresets('2026-12-31').map((preset) => preset.value)).toEqual(['2027-01-01', '2027-01-04', '2027-01-01'])
  })
})
