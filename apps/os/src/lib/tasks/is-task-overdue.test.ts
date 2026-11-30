import { describe, expect, it } from 'vitest'
import { isTaskDone } from '@/lib/tasks/is-task-done'
import { isTaskOverdue } from '@/lib/tasks/is-task-overdue'

describe('isTaskDone', () => {
  it('treats completed, canceled and duplicate as done', () => {
    expect(['completed', 'canceled', 'duplicate'].every((type) => isTaskDone(type as never))).toBe(true)
    expect(['triage', 'backlog', 'unstarted', 'started'].some((type) => isTaskDone(type as never))).toBe(false)
  })
})

describe('isTaskOverdue', () => {
  it('is overdue only when open and due before today', () => {
    expect(isTaskOverdue({ dueDate: '2026-11-29', stateType: 'unstarted' }, '2026-11-30')).toBe(true)
    expect(isTaskOverdue({ dueDate: '2026-11-30', stateType: 'unstarted' }, '2026-11-30')).toBe(false)
    expect(isTaskOverdue({ dueDate: '2026-11-29', stateType: 'completed' }, '2026-11-30')).toBe(false)
    expect(isTaskOverdue({ dueDate: null, stateType: 'started' }, '2026-11-30')).toBe(false)
  })
})
