import 'server-only'

import { LINEAR_ISSUE_FIELDS, linearIssueShape } from '@/lib/linear/linear-issue-fields'
import { linearGraphql } from '@/lib/linear/linear-graphql'
import { z } from 'zod'

/** The current state of up to 100 issues by ID. Deleted issues are missing from the result. */
export const getLinearIssues = async (ids: string[]) => {
  if (ids.length === 0) return []
  const data = await linearGraphql(
    `query($ids: [ID!]!) { issues(filter: { id: { in: $ids } }, first: 100) { nodes { ${LINEAR_ISSUE_FIELDS} } } }`,
    { ids: ids.slice(0, 100) },
    z.object({ issues: z.object({ nodes: z.array(linearIssueShape) }) }),
  )
  return data.issues.nodes
}
