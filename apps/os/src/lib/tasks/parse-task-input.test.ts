import { describe, expect, it } from 'vitest'
import { parseTaskInput } from '@/lib/tasks/parse-task-input'

const form = (values: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}

describe('parseTaskInput', () => {
  it('trims and collapses the title and keeps an empty description and due date as null', () => {
    expect(parseTaskInput(form({ title: '  Bernd   anrufen ', description: '  ', assigneeUserId: 'u1', dueDate: '' }), ['u1'])).toEqual({
      ok: true,
      value: { title: 'Bernd anrufen', description: null, assigneeUserId: 'u1', dueDate: null },
    })
  })

  it('keeps description lines and a valid due date', () => {
    const result = parseTaskInput(form({ title: 'Anrufen', description: '- Angebot\n- Termin', assigneeUserId: 'u2', dueDate: '2027-01-15' }), ['u1', 'u2'])
    expect(result).toEqual({ ok: true, value: { title: 'Anrufen', description: '- Angebot\n- Termin', assigneeUserId: 'u2', dueDate: '2027-01-15' } })
  })

  it('rejects a missing title, a non-member assignee and an impossible date', () => {
    expect(parseTaskInput(form({ title: ' ', assigneeUserId: 'u1' }), ['u1']).ok).toBe(false)
    expect(parseTaskInput(form({ title: 'A', assigneeUserId: 'x' }), ['u1']).ok).toBe(false)
    expect(parseTaskInput(form({ title: 'A', assigneeUserId: 'u1', dueDate: '2027-02-30' }), ['u1']).ok).toBe(false)
    expect(parseTaskInput(form({ title: 'A'.repeat(256), assigneeUserId: 'u1' }), ['u1']).ok).toBe(false)
  })
})
