import 'server-only'

import { getDb } from '@/lib/db/get-db'
import { task } from '@/lib/db/schema/tasks'
import type { LinearIssue } from '@/lib/linear/linear-issue-fields'

export type TaskOwner = { contactId: string }

/** Stores the link to a Linear issue that was just created from the OS. */
export const insertTask = async (input: { owner: TaskOwner; issue: LinearIssue; assigneeUserId: string; createdByUserId: string }) => {
  const [row] = await getDb()
    .insert(task)
    .values({
      id: crypto.randomUUID(),
      linearIssueId: input.issue.id,
      linearIdentifier: input.issue.identifier,
      linearUrl: input.issue.url,
      title: input.issue.title,
      dueDate: input.issue.dueDate,
      assigneeUserId: input.assigneeUserId,
      stateType: input.issue.state.type,
      completedAt: input.issue.completedAt ? new Date(input.issue.completedAt) : null,
      createdByUserId: input.createdByUserId,
      syncedAt: new Date(),
      ...input.owner,
    })
    .returning({ id: task.id })
  if (!row) throw new Error('Task insert returned no row')
  return row
}
