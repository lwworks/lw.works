import 'server-only'

import { requireUserId } from '@/lib/auth/require-user-id'
import { getVisibleContactTask } from '@/lib/db/tasks/get-visible-contact-task'
import { updateTaskFromLinear } from '@/lib/db/tasks/update-task-from-linear'
import { listMemberIdsByEmail } from '@/lib/db/users/list-member-ids-by-email'
import { getLinearTeamStateId } from '@/lib/linear/get-linear-team-state-id'
import { LinearError } from '@/lib/linear/linear-error'
import { setLinearIssueState } from '@/lib/linear/set-linear-issue-state'
import { isTaskDone } from '@/lib/tasks/is-task-done'

/**
 * Ticks a task off (Linear state type `completed`, "Done") or reopens it (`unstarted`, "Todo"). Any member who can see
 * the contact may do this. `done` is the state the member wants, so a double click doesn't flip it back.
 */
export const toggleContactTask = async (id: string, done: boolean) => {
  const userId = await requireUserId()
  const task = await getVisibleContactTask(id)
  if (!task) return { ok: false as const, message: 'Aufgabe wurde nicht gefunden.' }
  if (isTaskDone(task.stateType) === done) return { ok: true as const }

  try {
    const stateId = await getLinearTeamStateId(done ? 'completed' : 'unstarted')
    const issue = await setLinearIssueState(task.linearIssueId, stateId)
    const assigneeEmail = issue.assignee?.email
    const assigneeUserId = assigneeEmail ? ((await listMemberIdsByEmail([assigneeEmail])).get(assigneeEmail.toLowerCase()) ?? null) : null
    await updateTaskFromLinear(task.id, issue, assigneeUserId, done ? userId : null)
    return { ok: true as const }
  } catch (error) {
    if (error instanceof LinearError) return { ok: false as const, message: error.message }
    throw error
  }
}
