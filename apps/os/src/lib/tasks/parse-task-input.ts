import { parseDateKey } from '@/lib/format/parse-date-key'

export type TaskInput = { title: string; description: string | null; assigneeUserId: string; dueDate: string | null }

const MAX_TITLE = 255
const MAX_DESCRIPTION = 10_000

/**
 * Reads the "Neue Aufgabe" form: title (required), description (Markdown, optional), assignee (must be one of
 * `memberIds`) and due date (`YYYY-MM-DD`, optional).
 */
export const parseTaskInput = (
  formData: FormData,
  memberIds: string[],
): { ok: true; value: TaskInput } | { ok: false; message: string } => {
  const text = (name: string) => {
    const value = formData.get(name)
    return typeof value === 'string' ? value.trim() : ''
  }

  const title = text('title').replace(/\s+/g, ' ')
  if (!title) return { ok: false, message: 'Bitte einen Titel eingeben.' }
  if (title.length > MAX_TITLE) return { ok: false, message: `Der Titel darf höchstens ${MAX_TITLE} Zeichen lang sein.` }

  const description = text('description')
  if (description.length > MAX_DESCRIPTION) {
    return { ok: false, message: `Die Beschreibung darf höchstens ${MAX_DESCRIPTION.toLocaleString('de-DE')} Zeichen lang sein.` }
  }

  const assigneeUserId = text('assigneeUserId')
  if (!memberIds.includes(assigneeUserId)) return { ok: false, message: 'Bitte eine zuständige Person auswählen.' }

  const dueDate = text('dueDate')
  if (dueDate && !parseDateKey(dueDate)) return { ok: false, message: 'Das Fälligkeitsdatum ist ungültig.' }

  return { ok: true, value: { title, description: description || null, assigneeUserId, dueDate: dueDate || null } }
}
