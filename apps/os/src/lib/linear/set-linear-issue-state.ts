import 'server-only'

import { LinearError } from '@/lib/linear/linear-error'
import { LINEAR_ISSUE_FIELDS, linearIssueShape } from '@/lib/linear/linear-issue-fields'
import { linearGraphql } from '@/lib/linear/linear-graphql'
import { z } from 'zod'

/** Moves an issue to another workflow state and returns the issue as Linear now has it. */
export const setLinearIssueState = async (issueId: string, stateId: string) => {
  const data = await linearGraphql(
    `mutation($id: String!, $stateId: String!) { issueUpdate(id: $id, input: { stateId: $stateId }) { success issue { ${LINEAR_ISSUE_FIELDS} } } }`,
    { id: issueId, stateId },
    z.object({ issueUpdate: z.object({ success: z.boolean(), issue: linearIssueShape.nullable() }) }),
  )
  if (!data.issueUpdate.success || !data.issueUpdate.issue) throw new LinearError('Linear hat den Status nicht geändert.')
  return data.issueUpdate.issue
}
