import 'server-only'

import { getDb } from '@/lib/db/get-db'
import { user } from '@/lib/db/schema/auth'
import { task, type LinearStateType } from '@/lib/db/schema/tasks'
import { desc, eq } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'

export type TaskPerson = { name: string; image: string | null }

export type TaskListItem = {
  id: string
  linearIssueId: string
  identifier: string
  url: string
  title: string
  dueDate: string | null
  stateType: LinearStateType
  completedAt: Date | null
  assignee: TaskPerson | null
  creator: TaskPerson
  completedBy: TaskPerson | null
  createdAt: Date
  syncedAt: Date
}

const assignee = alias(user, 'assignee')
const creator = alias(user, 'creator')
const completer = alias(user, 'completer')

/** Tasks of one contact, newest first. The caller checks that the contact is visible (`getVisibleContact`). */
export const listContactTasks = async (contactId: string): Promise<TaskListItem[]> => {
  const rows = await getDb()
    .select({
      id: task.id,
      linearIssueId: task.linearIssueId,
      identifier: task.linearIdentifier,
      url: task.linearUrl,
      title: task.title,
      dueDate: task.dueDate,
      stateType: task.stateType,
      completedAt: task.completedAt,
      createdAt: task.createdAt,
      syncedAt: task.syncedAt,
      assigneeName: assignee.name,
      assigneeImage: assignee.image,
      creatorName: creator.name,
      creatorImage: creator.image,
      completerName: completer.name,
      completerImage: completer.image,
    })
    .from(task)
    .innerJoin(creator, eq(task.createdByUserId, creator.id))
    .leftJoin(assignee, eq(task.assigneeUserId, assignee.id))
    .leftJoin(completer, eq(task.completedByUserId, completer.id))
    .where(eq(task.contactId, contactId))
    .orderBy(desc(task.createdAt))
  return rows.map(({ assigneeName, assigneeImage, creatorName, creatorImage, completerName, completerImage, ...row }) => ({
    ...row,
    assignee: assigneeName === null ? null : { name: assigneeName, image: assigneeImage },
    creator: { name: creatorName, image: creatorImage },
    completedBy: completerName === null ? null : { name: completerName, image: completerImage },
  }))
}
