import type { LinearStateType } from '@/lib/db/schema/tasks'
import { z } from 'zod'

/** GraphQL selection for the issue fields the OS caches; parse the result with `linearIssueShape`. */
export const LINEAR_ISSUE_FIELDS = 'id identifier url title dueDate completedAt state { type } assignee { email }'

export const linearIssueShape = z.object({
  id: z.string(),
  identifier: z.string(),
  url: z.string(),
  title: z.string(),
  dueDate: z.string().nullable(),
  completedAt: z.string().nullable(),
  state: z.object({ type: z.string().transform((type) => type as LinearStateType) }),
  assignee: z.object({ email: z.string() }).nullable(),
})

export type LinearIssue = z.infer<typeof linearIssueShape>
