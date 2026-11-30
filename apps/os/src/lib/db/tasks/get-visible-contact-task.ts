import 'server-only'

import { requireUserId } from '@/lib/auth/require-user-id'
import { visibleContactWhere } from '@/lib/db/contacts/visible-contact-where'
import { getDb } from '@/lib/db/get-db'
import { contact } from '@/lib/db/schema/crm'
import { task } from '@/lib/db/schema/tasks'
import { and, eq } from 'drizzle-orm'

/** A task whose contact the signed-in user can see, or null. */
export const getVisibleContactTask = async (id: string) => {
  const userId = await requireUserId()
  const [row] = await getDb()
    .select({ id: task.id, linearIssueId: task.linearIssueId, stateType: task.stateType })
    .from(task)
    .innerJoin(contact, eq(task.contactId, contact.id))
    .where(and(eq(task.id, id), visibleContactWhere(userId)))
    .limit(1)
  return row ?? null
}
