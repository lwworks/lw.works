import 'server-only'

import { getDb } from '@/lib/db/get-db'
import { task } from '@/lib/db/schema/tasks'
import type { LinearIssue } from '@/lib/linear/linear-issue-fields'
import { eq } from 'drizzle-orm'

/**
 * Overwrites the cached fields of a task with the issue as Linear has it. `assigneeUserId` is the OS member with the
 * assignee's email (null when nobody or a non-member is assigned). `completedByUserId` is only passed when the
 * change was made in the OS; otherwise it is kept while done and cleared once reopened.
 */
export const updateTaskFromLinear = async (
  id: string,
  issue: LinearIssue,
  assigneeUserId: string | null,
  completedByUserId?: string | null,
) => {
  const completedAt = issue.completedAt ? new Date(issue.completedAt) : null
  await getDb()
    .update(task)
    .set({
      linearIdentifier: issue.identifier,
      linearUrl: issue.url,
      title: issue.title,
      dueDate: issue.dueDate,
      assigneeUserId,
      stateType: issue.state.type,
      completedAt,
      ...(completedByUserId !== undefined ? { completedByUserId } : completedAt ? {} : { completedByUserId: null }),
      syncedAt: new Date(),
    })
    .where(eq(task.id, id))
}
