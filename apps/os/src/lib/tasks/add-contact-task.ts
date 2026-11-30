import 'server-only'

import { requireUserId } from '@/lib/auth/require-user-id'
import { formatContactName } from '@/lib/contacts/format-contact-name'
import { getVisibleContact } from '@/lib/db/contacts/get-visible-contact'
import { insertTask } from '@/lib/db/tasks/insert-task'
import { listMembers } from '@/lib/db/users/list-members'
import { createLinearAttachment } from '@/lib/linear/create-linear-attachment'
import { createLinearIssue } from '@/lib/linear/create-linear-issue'
import { getLinearTeamStateId } from '@/lib/linear/get-linear-team-state-id'
import { getLinearUserIdByEmail } from '@/lib/linear/get-linear-user-id-by-email'
import { LinearError } from '@/lib/linear/linear-error'
import { getContactUrl } from '@/lib/tasks/get-contact-url'
import { parseTaskInput } from '@/lib/tasks/parse-task-input'

/**
 * Creates a task on a contact the signed-in user can see: first the issue in Linear (state "Todo", shown as created
 * by the member), then a link back to the contact, then the row in `task`. Nothing is stored when Linear fails.
 */
export const addContactTask = async (displayId: number, formData: FormData) => {
  const userId = await requireUserId()
  const contact = await getVisibleContact(displayId)
  if (!contact) return { ok: false as const, message: 'Kontakt wurde nicht gefunden.' }

  const members = await listMembers()
  const parsed = parseTaskInput(
    formData,
    members.map((member) => member.id),
  )
  if (!parsed.ok) return parsed
  const input = parsed.value
  const assignee = members.find((member) => member.id === input.assigneeUserId)
  const creator = members.find((member) => member.id === userId)
  if (!assignee || !creator) return { ok: false as const, message: 'Bitte eine zuständige Person auswählen.' }

  try {
    const [assigneeLinearId, stateId] = await Promise.all([getLinearUserIdByEmail(assignee.email), getLinearTeamStateId('unstarted')])
    if (!assigneeLinearId) return { ok: false as const, message: `${assignee.name} hat in Linear kein Konto mit ${assignee.email}.` }

    const issue = await createLinearIssue({
      title: input.title,
      description: input.description,
      assigneeId: assigneeLinearId,
      dueDate: input.dueDate,
      stateId,
      createAsUser: creator.name,
      displayIconUrl: creator.image,
    })

    try {
      await createLinearAttachment({
        issueId: issue.id,
        url: getContactUrl(contact.displayId),
        title: formatContactName(contact.firstName, contact.lastName),
        subtitle: 'Kontakt im lw.works OS',
      })
    } catch (error) {
      console.error(`Linking ${issue.identifier} to contact ${contact.displayId} failed`, error)
    }

    await insertTask({ owner: { contactId: contact.id }, issue, assigneeUserId: assignee.id, createdByUserId: userId })
    return { ok: true as const, identifier: issue.identifier, url: issue.url }
  } catch (error) {
    if (error instanceof LinearError) return { ok: false as const, message: error.message }
    throw error
  }
}
