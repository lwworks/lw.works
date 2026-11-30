import 'server-only'

import type { TaskListItem } from '@/lib/db/tasks/list-contact-tasks'
import { updateTaskFromLinear } from '@/lib/db/tasks/update-task-from-linear'
import { listMemberIdsByEmail } from '@/lib/db/users/list-member-ids-by-email'
import { getLinearIssues } from '@/lib/linear/get-linear-issues'

const STALE_MS = 5 * 60_000

/**
 * Updates tasks last read from Linear more than five minutes ago (title, due date, assignee, state), so changes made
 * in Linear show up in the OS. Returns true when it wrote anything. Linear errors are logged and the cached state is
 * kept. Replaced by the Linear webhook later.
 */
export const refreshTasksFromLinear = async (tasks: TaskListItem[]) => {
  const stale = tasks.filter((task) => Date.now() - task.syncedAt.getTime() > STALE_MS)
  if (stale.length === 0) return false
  try {
    const issues = await getLinearIssues(stale.map((task) => task.linearIssueId))
    const memberIds = await listMemberIdsByEmail(issues.flatMap((issue) => (issue.assignee ? [issue.assignee.email] : [])))
    const byIssueId = new Map(issues.map((issue) => [issue.id, issue]))
    await Promise.all(
      stale.flatMap((task) => {
        const issue = byIssueId.get(task.linearIssueId)
        if (!issue) return []
        const assigneeUserId = issue.assignee ? (memberIds.get(issue.assignee.email.toLowerCase()) ?? null) : null
        return [updateTaskFromLinear(task.id, issue, assigneeUserId)]
      }),
    )
    return true
  } catch (error) {
    console.error('Refreshing tasks from Linear failed', error)
    return false
  }
}
