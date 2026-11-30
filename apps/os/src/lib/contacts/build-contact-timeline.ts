import type { NoteListItem } from '@/lib/db/notes/list-notes'
import type { TaskListItem } from '@/lib/db/tasks/list-contact-tasks'

export type TimelineActor = { name: string; image: string | null }

export type TimelineEvent = {
  kind: 'event'
  id: string
  at: Date
  type: 'created' | 'edited' | 'google_update' | 'task_created' | 'task_completed'
  actor: TimelineActor | null
  /** The Linear issue of `task_created` / `task_completed`. */
  task?: { identifier: string; url: string; title: string }
}

export type TimelineItem = { kind: 'note'; id: string; at: Date; note: NoteListItem } | TimelineEvent

/** Edits within this long after creating are part of creating the contact, not a separate event. */
const SAME_MOMENT_MS = 60_000

/**
 * A contact's notes and activity, newest first. Activity comes from the contact's own timestamps: created (with the
 * creator), last edited in the OS (`syncedFieldsEditedAt`, no actor stored) and last update from Google Contacts.
 * Tasks add "created" (with the creator) and, once completed, "completed" (with the member who ticked it off in the OS;
 * no actor when it was done in Linear).
 */
export const buildContactTimeline = (
  contact: {
    createdAt: Date
    creator: TimelineActor
    syncedFieldsEditedAt: Date | null
    lastInboundAt: Date | null
  },
  notes: NoteListItem[],
  tasks: TaskListItem[] = [],
): TimelineItem[] => {
  const after = (at: Date | null): at is Date => at !== null && at.getTime() - contact.createdAt.getTime() > SAME_MOMENT_MS
  const items: TimelineItem[] = [
    ...notes.map((note) => ({ kind: 'note' as const, id: note.id, at: note.createdAt, note })),
    { kind: 'event', id: 'created', at: contact.createdAt, type: 'created', actor: contact.creator },
  ]
  for (const task of tasks) {
    const issue = { identifier: task.identifier, url: task.url, title: task.title }
    items.push({ kind: 'event', id: `task-created-${task.id}`, at: task.createdAt, type: 'task_created', actor: task.creator, task: issue })
    if (task.stateType === 'completed' && task.completedAt) {
      items.push({ kind: 'event', id: `task-completed-${task.id}`, at: task.completedAt, type: 'task_completed', actor: task.completedBy, task: issue })
    }
  }
  if (after(contact.syncedFieldsEditedAt)) {
    items.push({ kind: 'event', id: 'edited', at: contact.syncedFieldsEditedAt, type: 'edited', actor: null })
  }
  if (after(contact.lastInboundAt)) {
    items.push({ kind: 'event', id: 'google_update', at: contact.lastInboundAt, type: 'google_update', actor: null })
  }
  return items.sort((a, b) => b.at.getTime() - a.at.getTime())
}
