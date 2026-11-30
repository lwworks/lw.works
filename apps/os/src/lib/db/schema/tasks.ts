import { sql } from 'drizzle-orm'
import { check, date, index, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { user } from './auth'
import { company, contact } from './crm'
import { project } from './projects'

const timestamptz = (name: string) => timestamp(name, { withTimezone: true })

/** Linear's workflow state types. `completed`, `canceled` and `duplicate` count as done in the OS. */
export type LinearStateType = 'triage' | 'backlog' | 'unstarted' | 'started' | 'completed' | 'canceled' | 'duplicate'

/**
 * A task on exactly one contact, company or project (only contacts so far). The task itself is a Linear issue in the
 * team `LINEAR_TASK_TEAM_ID`; this row links it and caches what the OS shows (title, due date, assignee, state), so
 * pages don't ask Linear on every load. The description lives only in Linear. `completedByUserId` is set when a member
 * ticks the task off in the OS; `syncedAt` is the last time the cached fields were read from Linear.
 */
export const task = pgTable(
  'task',
  {
    id: text('id').primaryKey(),
    linearIssueId: text('linear_issue_id').notNull().unique(),
    linearIdentifier: text('linear_identifier').notNull(),
    linearUrl: text('linear_url').notNull(),
    title: text('title').notNull(),
    dueDate: date('due_date', { mode: 'string' }),
    assigneeUserId: text('assignee_user_id').references(() => user.id, { onDelete: 'set null' }),
    stateType: text('state_type').$type<LinearStateType>().notNull(),
    completedAt: timestamptz('completed_at'),
    completedByUserId: text('completed_by_user_id').references(() => user.id, { onDelete: 'set null' }),
    contactId: text('contact_id').references(() => contact.id, { onDelete: 'cascade' }),
    companyId: text('company_id').references(() => company.id, { onDelete: 'cascade' }),
    projectId: text('project_id').references(() => project.id, { onDelete: 'cascade' }),
    createdByUserId: text('created_by_user_id')
      .notNull()
      .references(() => user.id),
    syncedAt: timestamptz('synced_at').notNull(),
    createdAt: timestamptz('created_at').defaultNow().notNull(),
    updatedAt: timestamptz('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('task_contact_idx').on(table.contactId, table.createdAt),
    index('task_company_idx').on(table.companyId, table.createdAt),
    index('task_project_idx').on(table.projectId, table.createdAt),
    index('task_assignee_idx').on(table.assigneeUserId, table.dueDate),
    check('task_single_owner', sql`num_nonnulls(${table.contactId}, ${table.companyId}, ${table.projectId}) = 1`),
  ],
)

export type Task = typeof task.$inferSelect
