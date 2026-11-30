import 'server-only'

import { getLinearTaskTeamId } from '@/lib/linear/get-linear-task-team-id'
import { LinearError } from '@/lib/linear/linear-error'
import { LINEAR_ISSUE_FIELDS, linearIssueShape } from '@/lib/linear/linear-issue-fields'
import { linearGraphql } from '@/lib/linear/linear-graphql'
import { z } from 'zod'

/**
 * Creates an issue in the task team. `createAsUser` / `displayIconUrl` make Linear show the OS member who created it
 * instead of the app (only allowed for app tokens).
 */
export const createLinearIssue = async (input: {
  title: string
  description: string | null
  assigneeId: string
  dueDate: string | null
  stateId: string
  createAsUser: string
  displayIconUrl: string | null
}) => {
  const data = await linearGraphql(
    `mutation($input: IssueCreateInput!) { issueCreate(input: $input) { success issue { ${LINEAR_ISSUE_FIELDS} } } }`,
    {
      input: {
        teamId: getLinearTaskTeamId(),
        title: input.title,
        ...(input.description ? { description: input.description } : {}),
        assigneeId: input.assigneeId,
        ...(input.dueDate ? { dueDate: input.dueDate } : {}),
        stateId: input.stateId,
        createAsUser: input.createAsUser,
        ...(input.displayIconUrl ? { displayIconUrl: input.displayIconUrl } : {}),
      },
    },
    z.object({ issueCreate: z.object({ success: z.boolean(), issue: linearIssueShape.nullable() }) }),
  )
  if (!data.issueCreate.success || !data.issueCreate.issue) throw new LinearError('Linear hat die Aufgabe nicht angelegt.')
  return data.issueCreate.issue
}
